package com.blinkchallenge.detection

import kotlin.math.abs

/**
 * Stateful, deterministic eye-blink detection engine operating on ML Kit eye-open probabilities.
 *
 * Designed as an independent pure-Kotlin class with injected monotonic timestamps so it can be
 * thoroughly unit-tested without CameraX or Android framework dependencies.
 */
class BlinkDetectionEngine(
    private var config: BlinkConfig = BlinkConfig()
) {
    private var state: BlinkState = BlinkState.OPEN
    private var totalBlinks: Int = 0
    private var lastTimestampMs: Long = Long.MIN_VALUE
    private var lastTrackingId: Int? = null

    private var openStartTimestampMs: Long? = null
    private var closedStartTimestampMs: Long? = null
    private var isFreshOpenVerified: Boolean = false
    private var awaitingOpenAfterInvalidation: Boolean = false

    private var smoothedLeft: Float? = null
    private var smoothedRight: Float? = null

    private var calibrationOpenCount: Int = 0

    @Synchronized
    fun updateConfig(newConfig: BlinkConfig) {
        config = newConfig
    }

    @Synchronized
    fun getConfig(): BlinkConfig = config

    @Synchronized
    fun getState(): BlinkState = state

    @Synchronized
    fun getTotalBlinks(): Int = totalBlinks

    @Synchronized
    fun isCalibrationStable(): Boolean = calibrationOpenCount >= config.calibrationOpenFramesRequired

    @Synchronized
    fun getCalibrationProgress(): Float {
        if (config.calibrationOpenFramesRequired <= 0) return 1f
        return (calibrationOpenCount.toFloat() / config.calibrationOpenFramesRequired.toFloat())
            .coerceIn(0f, 1f)
    }

    /**
     * Resets the finite state machine and optionally clears the blink counter.
     */
    @Synchronized
    fun reset(resetCount: Boolean = true) {
        state = BlinkState.OPEN
        if (resetCount) {
            totalBlinks = 0
        }
        lastTimestampMs = Long.MIN_VALUE
        lastTrackingId = null
        openStartTimestampMs = null
        closedStartTimestampMs = null
        isFreshOpenVerified = false
        awaitingOpenAfterInvalidation = false
        smoothedLeft = null
        smoothedRight = null
        calibrationOpenCount = 0
    }

    /**
     * Notifies the engine that face tracking was lost or unreliable.
     * Immediately invalidates any in-progress blink cycle.
     */
    @Synchronized
    fun onFaceLost(timestampMs: Long): DetectionResult {
        if (timestampMs <= lastTimestampMs && lastTimestampMs != Long.MIN_VALUE) {
            return buildResult(timestampMs, blinkDetected = false, left = null, right = null, reason = "duplicate_timestamp")
        }
        lastTimestampMs = timestampMs
        lastTrackingId = null
        calibrationOpenCount = 0
        invalidateCycle(awaitOpen = false)
        return buildResult(timestampMs, blinkDetected = false, left = null, right = null, reason = "face_lost")
    }

    /**
     * Processes a single frame's eye-open probabilities at a monotonic [timestampMs].
     *
     * @param leftEyeOpenProbability ML Kit probability in [0, 1], or null if unavailable.
     * @param rightEyeOpenProbability ML Kit probability in [0, 1], or null if unavailable.
     * @param timestampMs Monotonic timestamp in milliseconds.
     * @param trackingId Optional ML Kit face tracking ID; changing IDs resets the cycle.
     * @param countingEnabled When false (e.g. during calibration), tracks baseline without incrementing [totalBlinks].
     */
    @Synchronized
    fun processFrame(
        leftEyeOpenProbability: Float?,
        rightEyeOpenProbability: Float?,
        timestampMs: Long,
        trackingId: Int? = null,
        countingEnabled: Boolean = true
    ): DetectionResult {
        // Rule 8 & 9: Ignore duplicate or out-of-order timestamps.
        if (lastTimestampMs != Long.MIN_VALUE && timestampMs <= lastTimestampMs) {
            return buildResult(
                timestampMs = timestampMs,
                blinkDetected = false,
                left = smoothedLeft,
                right = smoothedRight,
                reason = "duplicate_or_non_monotonic_timestamp"
            )
        }
        lastTimestampMs = timestampMs

        // Rule 6: Tracking ID change means primary face changed; reset uncertain state.
        if (trackingId != null && lastTrackingId != null && trackingId != lastTrackingId) {
            calibrationOpenCount = 0
            invalidateCycle(awaitOpen = false)
        }
        if (trackingId != null) {
            lastTrackingId = trackingId
        }

        // Rule 5: Missing or invalid probabilities must invalidate the current uncertain cycle.
        if (!isValidProbability(leftEyeOpenProbability) || !isValidProbability(rightEyeOpenProbability)) {
            calibrationOpenCount = 0
            invalidateCycle(awaitOpen = false)
            return buildResult(
                timestampMs = timestampMs,
                blinkDetected = false,
                left = null,
                right = null,
                reason = "missing_eye_probabilities"
            )
        }

        val rawLeft = leftEyeOpenProbability!!
        val rawRight = rightEyeOpenProbability!!

        // Rule 10: Optional temporal EMA smoothing combined with threshold hysteresis.
        val left = applySmoothing(rawLeft, smoothedLeft).also { smoothedLeft = it }
        val right = applySmoothing(rawRight, smoothedRight).also { smoothedRight = it }

        val bothOpen = left >= config.openThreshold && right >= config.openThreshold
        val bothClosed = left <= config.closeThreshold && right <= config.closeThreshold
        val isAsymmetricWink = isAsymmetricWink(left, right)

        if (bothOpen && !isAsymmetricWink) {
            calibrationOpenCount++
        } else {
            calibrationOpenCount = 0
        }

        // If a previous cycle was invalidated due to prolonged closure or wink, wait until both eyes open cleanly.
        if (awaitingOpenAfterInvalidation) {
            if (bothOpen && !isAsymmetricWink) {
                awaitingOpenAfterInvalidation = false
                state = BlinkState.OPEN
                openStartTimestampMs = timestampMs
                isFreshOpenVerified = config.minimumOpenDurationMs == 0L
            }
            return buildResult(timestampMs, blinkDetected = false, left = left, right = right, reason = "awaiting_reopen")
        }

        var blinkDetected = false
        var invalidationReason: String? = null

        when (state) {
            BlinkState.OPEN -> {
                if (bothOpen && !isAsymmetricWink) {
                    if (openStartTimestampMs == null) {
                        openStartTimestampMs = timestampMs
                    }
                    val openElapsed = timestampMs - (openStartTimestampMs ?: timestampMs)
                    if (openElapsed >= config.minimumOpenDurationMs) {
                        isFreshOpenVerified = true
                    }
                } else if (isAsymmetricWink) {
                    // Rule 4: One-eye wink must not initiate or count as a bilateral blink.
                    invalidateCycle(awaitOpen = true)
                    invalidationReason = "asymmetric_wink"
                } else if (!isFreshOpenVerified) {
                    // Rule 7: Require a fresh, stable open-eye state before starting a blink cycle.
                    openStartTimestampMs = null
                    invalidationReason = "unverified_open_state"
                } else if (bothClosed) {
                    // Fast-frame transition: OPEN -> CLOSING -> CLOSED.
                    state = BlinkState.CLOSED
                    closedStartTimestampMs = timestampMs
                    openStartTimestampMs = null
                } else {
                    // Transition OPEN -> CLOSING.
                    state = BlinkState.CLOSING
                    openStartTimestampMs = null
                }
            }

            BlinkState.CLOSING -> {
                if (isAsymmetricWink) {
                    invalidateCycle(awaitOpen = true)
                    invalidationReason = "asymmetric_wink"
                } else if (bothClosed) {
                    state = BlinkState.CLOSED
                    closedStartTimestampMs = timestampMs
                } else if (bothOpen) {
                    // Rule 3: Partial closure (never reached CLOSED) returns to OPEN without counting.
                    state = BlinkState.OPEN
                    openStartTimestampMs = timestampMs
                    isFreshOpenVerified = config.minimumOpenDurationMs == 0L
                    invalidationReason = "partial_blink"
                }
            }

            BlinkState.CLOSED -> {
                val closedStart = closedStartTimestampMs ?: timestampMs
                val closedDuration = timestampMs - closedStart

                if (closedDuration > config.maximumClosedDurationMs) {
                    // Rule 2: Prolonged closure must invalidate and not produce repeated or delayed counts.
                    invalidateCycle(awaitOpen = true)
                    invalidationReason = "prolonged_closure"
                } else if (isAsymmetricWink) {
                    invalidateCycle(awaitOpen = true)
                    invalidationReason = "asymmetric_wink"
                } else if (bothOpen) {
                    if (closedDuration >= config.minimumClosedDurationMs) {
                        // Valid fast-frame cycle: CLOSED -> REOPENING -> OPEN.
                        if (countingEnabled) {
                            totalBlinks++
                            blinkDetected = true
                        }
                        completeBlinkToOpen(timestampMs)
                    } else {
                        invalidateCycle(awaitOpen = false)
                        openStartTimestampMs = timestampMs
                        isFreshOpenVerified = config.minimumOpenDurationMs == 0L
                        invalidationReason = "closure_too_short"
                    }
                } else if (!bothClosed) {
                    // Transition CLOSED -> REOPENING.
                    state = BlinkState.REOPENING
                }
            }

            BlinkState.REOPENING -> {
                val closedStart = closedStartTimestampMs ?: timestampMs
                val totalClosedDuration = timestampMs - closedStart

                if (totalClosedDuration > config.maximumClosedDurationMs) {
                    invalidateCycle(awaitOpen = true)
                    invalidationReason = "prolonged_closure"
                } else if (isAsymmetricWink) {
                    invalidateCycle(awaitOpen = true)
                    invalidationReason = "asymmetric_wink"
                } else if (bothOpen) {
                    if (totalClosedDuration >= config.minimumClosedDurationMs) {
                        if (countingEnabled) {
                            totalBlinks++
                            blinkDetected = true
                        }
                        completeBlinkToOpen(timestampMs)
                    } else {
                        invalidateCycle(awaitOpen = false)
                        openStartTimestampMs = timestampMs
                        isFreshOpenVerified = config.minimumOpenDurationMs == 0L
                        invalidationReason = "closure_too_short"
                    }
                } else if (bothClosed) {
                    // Eyes dipped closed again while reopening; remain in CLOSED keeping original start time.
                    state = BlinkState.CLOSED
                }
            }
        }

        return buildResult(
            timestampMs = timestampMs,
            blinkDetected = blinkDetected,
            left = left,
            right = right,
            reason = invalidationReason
        )
    }

    private fun completeBlinkToOpen(timestampMs: Long) {
        state = BlinkState.OPEN
        closedStartTimestampMs = null
        openStartTimestampMs = timestampMs
        isFreshOpenVerified = config.minimumOpenDurationMs == 0L
    }

    private fun invalidateCycle(awaitOpen: Boolean) {
        state = BlinkState.OPEN
        openStartTimestampMs = null
        closedStartTimestampMs = null
        isFreshOpenVerified = false
        awaitingOpenAfterInvalidation = awaitOpen
        if (!awaitOpen) {
            smoothedLeft = null
            smoothedRight = null
        }
    }

    private fun isValidProbability(value: Float?): Boolean {
        return value != null && !value.isNaN() && value in 0f..1f
    }

    private fun applySmoothing(raw: Float, previous: Float?): Float {
        if (config.smoothingAlpha >= 1f || previous == null) {
            return raw
        }
        return config.smoothingAlpha * raw + (1f - config.smoothingAlpha) * previous
    }

    private fun isAsymmetricWink(left: Float, right: Float): Boolean {
        val diff = abs(left - right)
        val oneOpenOneClosed =
            (left >= config.openThreshold && right <= config.closeThreshold) ||
                (right >= config.openThreshold && left <= config.closeThreshold)
        return oneOpenOneClosed || diff > config.asymmetryMaxDifference
    }

    private fun buildResult(
        timestampMs: Long,
        blinkDetected: Boolean,
        left: Float?,
        right: Float?,
        reason: String?
    ): DetectionResult {
        return DetectionResult(
            state = state,
            blinkDetected = blinkDetected,
            totalBlinks = totalBlinks,
            timestampMs = timestampMs,
            leftEyeOpenProbability = left,
            rightEyeOpenProbability = right,
            isReadyForNextBlink = state == BlinkState.OPEN && isFreshOpenVerified && !awaitingOpenAfterInvalidation,
            invalidationReason = reason
        )
    }
}
