package com.blinkchallenge.eyegaze

import kotlin.math.abs

/**
 * 5-step interactive calibration state machine for Eye Gaze Tracking:
 * CAMERA_SETUP -> CENTER -> LEFT -> RIGHT -> UP -> DOWN -> COMPLETED (or FAILED).
 *
 * Rejects calibration if head moved significantly or directional separation is insufficient.
 */
class EyeGazeCalibration(
    private val setupFramesRequired: Int = 4,
    private val samplesPerDirection: Int = 8,
    private val stageTimeoutMs: Long = 15000L,
    private val minHorizontalSeparation: Float = 0.05f,
    private val minVerticalSeparation: Float = 0.04f,
    private val maxHeadDriftDegrees: Float = 11f
) {
    private var stage: GazeCalibrationStage = GazeCalibrationStage.IDLE
    private var stageStartedAtMs: Long = 0L
    private var setupGoodFrames: Int = 0

    private val centerSamples = mutableListOf<NormalizedIrisPosition>()
    private val leftSamples = mutableListOf<NormalizedIrisPosition>()
    private val rightSamples = mutableListOf<NormalizedIrisPosition>()
    private val upSamples = mutableListOf<NormalizedIrisPosition>()
    private val downSamples = mutableListOf<NormalizedIrisPosition>()

    private var referenceYaw: Float? = null
    private var referencePitch: Float? = null
    private var failureReason: String? = null
    private var calibratedProfile: CalibratedGazeProfile? = null

    @Synchronized
    fun getStage(): GazeCalibrationStage = stage

    @Synchronized
    fun getFailureReason(): String? = failureReason

    @Synchronized
    fun getCalibratedProfile(): CalibratedGazeProfile? = calibratedProfile

    @Synchronized
    fun start(nowMs: Long) {
        reset()
        stage = GazeCalibrationStage.CAMERA_SETUP
        stageStartedAtMs = nowMs
    }

    @Synchronized
    fun reset() {
        stage = GazeCalibrationStage.IDLE
        stageStartedAtMs = 0L
        setupGoodFrames = 0
        centerSamples.clear()
        leftSamples.clear()
        rightSamples.clear()
        upSamples.clear()
        downSamples.clear()
        referenceYaw = null
        referencePitch = null
        failureReason = null
        calibratedProfile = null
    }

    @Synchronized
    fun getProgress(): Float {
        return when (stage) {
            GazeCalibrationStage.IDLE, GazeCalibrationStage.FAILED -> 0f
            GazeCalibrationStage.CAMERA_SETUP ->
                (setupGoodFrames.toFloat() / setupFramesRequired).coerceIn(0f, 1f)
            GazeCalibrationStage.CENTER ->
                (centerSamples.size.toFloat() / samplesPerDirection).coerceIn(0f, 1f)
            GazeCalibrationStage.LEFT ->
                (leftSamples.size.toFloat() / samplesPerDirection).coerceIn(0f, 1f)
            GazeCalibrationStage.RIGHT ->
                (rightSamples.size.toFloat() / samplesPerDirection).coerceIn(0f, 1f)
            GazeCalibrationStage.UP ->
                (upSamples.size.toFloat() / samplesPerDirection).coerceIn(0f, 1f)
            GazeCalibrationStage.DOWN ->
                (downSamples.size.toFloat() / samplesPerDirection).coerceIn(0f, 1f)
            GazeCalibrationStage.COMPLETED -> 1f
        }
    }

    /**
     * Advances calibration with a new iris observation.
     * Returns true if calibration just transitioned to COMPLETED or FAILED.
     */
    @Synchronized
    fun onSample(
        iris: NormalizedIrisPosition?,
        facePositioned: Boolean,
        quality: GazeQuality,
        headYawDeg: Float,
        headPitchDeg: Float,
        nowMs: Long
    ): Boolean {
        if (stage == GazeCalibrationStage.IDLE ||
            stage == GazeCalibrationStage.COMPLETED ||
            stage == GazeCalibrationStage.FAILED
        ) {
            return false
        }

        if (stageStartedAtMs > 0L && (nowMs - stageStartedAtMs) > stageTimeoutMs) {
            fail("Calibration timed out at ${stage.name.lowercase()}. Ensure good lighting and keep eyes visible.")
            return true
        }

        if (!facePositioned || iris == null || quality == GazeQuality.POOR) {
            if (stage == GazeCalibrationStage.CAMERA_SETUP) {
                setupGoodFrames = 0
            }
            return false
        }

        when (stage) {
            GazeCalibrationStage.CAMERA_SETUP -> {
                setupGoodFrames++
                if (setupGoodFrames >= setupFramesRequired) {
                    referenceYaw = headYawDeg
                    referencePitch = headPitchDeg
                    stage = GazeCalibrationStage.CENTER
                    stageStartedAtMs = nowMs
                }
            }

            GazeCalibrationStage.CENTER -> {
                centerSamples.add(iris)
                if (centerSamples.size >= samplesPerDirection) {
                    referenceYaw = headYawDeg
                    referencePitch = headPitchDeg
                    stage = GazeCalibrationStage.LEFT
                    stageStartedAtMs = nowMs
                }
            }

            GazeCalibrationStage.LEFT -> {
                if (isHeadDrifted(headYawDeg, headPitchDeg)) return false
                leftSamples.add(iris)
                if (leftSamples.size >= samplesPerDirection) {
                    stage = GazeCalibrationStage.RIGHT
                    stageStartedAtMs = nowMs
                }
            }

            GazeCalibrationStage.RIGHT -> {
                if (isHeadDrifted(headYawDeg, headPitchDeg)) return false
                rightSamples.add(iris)
                if (rightSamples.size >= samplesPerDirection) {
                    stage = GazeCalibrationStage.UP
                    stageStartedAtMs = nowMs
                }
            }

            GazeCalibrationStage.UP -> {
                if (isHeadDrifted(headYawDeg, headPitchDeg)) return false
                upSamples.add(iris)
                if (upSamples.size >= samplesPerDirection) {
                    stage = GazeCalibrationStage.DOWN
                    stageStartedAtMs = nowMs
                }
            }

            GazeCalibrationStage.DOWN -> {
                if (isHeadDrifted(headYawDeg, headPitchDeg)) return false
                downSamples.add(iris)
                if (downSamples.size >= samplesPerDirection) {
                    return validateAndComplete(quality)
                }
            }

            else -> Unit
        }
        return false
    }

    private fun isHeadDrifted(yaw: Float, pitch: Float): Boolean {
        val refY = referenceYaw ?: return false
        val refP = referencePitch ?: return false
        return abs(yaw - refY) > maxHeadDriftDegrees || abs(pitch - refP) > maxHeadDriftDegrees
    }

    private fun validateAndComplete(lastQuality: GazeQuality): Boolean {
        val cx = centerSamples.map { it.x }.average().toFloat()
        val cy = centerSamples.map { it.y }.average().toFloat()
        val lx = leftSamples.map { it.x }.average().toFloat()
        val rx = rightSamples.map { it.x }.average().toFloat()
        val uy = upSamples.map { it.y }.average().toFloat()
        val dy = downSamples.map { it.y }.average().toFloat()

        // Left should be smaller X than right (or if mirrored, handle separation cleanly)
        val horizSep = abs(rx - lx)
        val vertSep = abs(dy - uy)

        if (horizSep < minHorizontalSeparation || vertSep < minVerticalSeparation) {
            fail("Eye gaze separation between directions was too small. Keep your head still and move only your eyes toward each target.")
            return true
        }

        val leftThresh = (cx + lx) / 2f
        val rightThresh = (cx + rx) / 2f
        val upThresh = (cy + uy) / 2f
        val downThresh = (cy + dy) / 2f

        val profileQuality = if (horizSep >= 0.10f && vertSep >= 0.08f && lastQuality == GazeQuality.GOOD) {
            GazeQuality.GOOD
        } else {
            GazeQuality.FAIR
        }

        calibratedProfile = CalibratedGazeProfile(
            centerX = cx,
            centerY = cy,
            leftThresholdX = minOf(leftThresh, rightThresh),
            rightThresholdX = maxOf(leftThresh, rightThresh),
            upThresholdY = minOf(upThresh, downThresh),
            downThresholdY = maxOf(upThresh, downThresh),
            horizontalSeparation = horizSep,
            verticalSeparation = vertSep,
            quality = profileQuality
        )
        stage = GazeCalibrationStage.COMPLETED
        return true
    }

    private fun fail(reason: String) {
        failureReason = reason
        calibratedProfile = null
        stage = GazeCalibrationStage.FAILED
    }
}
