package com.blinkchallenge.eyegaze

import com.blinkchallenge.eyeopenness.EyePoint
import kotlin.math.abs

/**
 * Pure-Kotlin Eye Gaze estimator operating on normalized iris positions within ML Kit eye contours.
 *
 * Uses separate left and right iris-in-socket coordinates, temporal EMA smoothing, and
 * consecutive-frame hysteresis to prevent direction flickering. Never forces a direction
 * when tracking confidence or eye availability is insufficient.
 */
class EyeGazeAnalyzer(
    private val smoothingAlpha: Float = 0.42f,
    private val dwellFramesRequired: Int = 2
) {
    private var profile: CalibratedGazeProfile = DEFAULT_PROFILE

    private var smoothedX: Float? = null
    private var smoothedY: Float? = null
    private var stableDirection: GazeDirection = GazeDirection.UNKNOWN
    private var pendingDirection: GazeDirection = GazeDirection.UNKNOWN
    private var pendingCount: Int = 0
    private var lastTimestampMs: Long = Long.MIN_VALUE

    @Synchronized
    fun setCalibratedProfile(newProfile: CalibratedGazeProfile) {
        profile = newProfile
    }

    @Synchronized
    fun getCalibratedProfile(): CalibratedGazeProfile = profile

    @Synchronized
    fun resetCalibrationToDefault() {
        profile = DEFAULT_PROFILE
    }

    @Synchronized
    fun resetTrackingState() {
        smoothedX = null
        smoothedY = null
        stableDirection = GazeDirection.UNKNOWN
        pendingDirection = GazeDirection.UNKNOWN
        pendingCount = 0
        lastTimestampMs = Long.MIN_VALUE
    }

    /**
     * Computes normalized iris coordinates (x, y) in [0, 1] inside an eye contour using
     * darkness-weighted centroid over the grayscale luminance buffer.
     *
     * @param lumaRowReader Provides luma [0..255] at upright image coordinates (x, y).
     */
    fun estimateIrisInEye(
        contour: List<EyePoint>?,
        imageWidth: Int,
        imageHeight: Int,
        lumaRowReader: (x: Int, y: Int) -> Int
    ): NormalizedIrisPosition? {
        if (contour == null || contour.size < 8) return null

        var minX = Float.MAX_VALUE
        var maxX = -Float.MAX_VALUE
        var minY = Float.MAX_VALUE
        var maxY = -Float.MAX_VALUE
        for (pt in contour) {
            if (pt.x < minX) minX = pt.x
            if (pt.x > maxX) maxX = pt.x
            if (pt.y < minY) minY = pt.y
            if (pt.y > maxY) maxY = pt.y
        }

        val width = maxX - minX
        val height = maxY - minY
        if (width < 12f || height < 4f) return null

        // Focus on inner 80% horizontally and 76% vertically to avoid corner/lash noise
        val x0 = (minX + width * 0.10f).toInt().coerceIn(0, imageWidth - 1)
        val x1 = (maxX - width * 0.10f).toInt().coerceIn(x0 + 1, imageWidth - 1)
        val y0 = (minY + height * 0.12f).toInt().coerceIn(0, imageHeight - 1)
        val y1 = (maxY - height * 0.12f).toInt().coerceIn(y0 + 1, imageHeight - 1)

        var maxLuma = 0
        var minLuma = 255
        for (y in y0..y1) {
            for (x in x0..x1) {
                val luma = lumaRowReader(x, y)
                if (luma > maxLuma) maxLuma = luma
                if (luma < minLuma) minLuma = luma
            }
        }

        val contrast = maxLuma - minLuma
        if (contrast < 10) return null

        // Dark pixels (iris/pupil) contribute quadratically to centroid
        val threshold = minLuma + (contrast * 0.42f)
        var sumWeight = 0.0
        var sumX = 0.0
        var sumY = 0.0

        for (y in y0..y1) {
            for (x in x0..x1) {
                val luma = lumaRowReader(x, y)
                if (luma <= threshold) {
                    val w = (threshold - luma + 1.0) * (threshold - luma + 1.0)
                    sumWeight += w
                    sumX += x * w
                    sumY += y * w
                }
            }
        }

        if (sumWeight <= 0.0) return null

        val irisX = (sumX / sumWeight).toFloat()
        val irisY = (sumY / sumWeight).toFloat()

        val normX = ((irisX - minX) / width).coerceIn(0f, 1f)
        val normY = ((irisY - minY) / height).coerceIn(0f, 1f)
        return NormalizedIrisPosition(x = normX, y = normY)
    }

    /**
     * Combines left and right iris positions, applies EMA smoothing and hysteresis, and returns
     * an [EyeGazeEstimate].
     */
    @Synchronized
    fun process(
        leftIris: NormalizedIrisPosition?,
        rightIris: NormalizedIrisPosition?,
        quality: GazeQuality,
        timestampMs: Long
    ): EyeGazeEstimate {
        if (lastTimestampMs != Long.MIN_VALUE && timestampMs <= lastTimestampMs) {
            return EyeGazeEstimate(
                direction = stableDirection,
                quality = quality,
                leftEyeAvailable = leftIris != null,
                rightEyeAvailable = rightIris != null,
                normX = smoothedX ?: 0.5f,
                normY = smoothedY ?: 0.5f,
                timestampMs = timestampMs
            )
        }
        lastTimestampMs = timestampMs

        val leftOk = leftIris != null
        val rightOk = rightIris != null

        if (!leftOk && !rightOk || quality == GazeQuality.POOR) {
            stableDirection = GazeDirection.UNKNOWN
            pendingDirection = GazeDirection.UNKNOWN
            pendingCount = 0
            return EyeGazeEstimate(
                direction = GazeDirection.UNKNOWN,
                quality = quality,
                leftEyeAvailable = leftOk,
                rightEyeAvailable = rightOk,
                normX = smoothedX ?: 0.5f,
                normY = smoothedY ?: 0.5f,
                timestampMs = timestampMs
            )
        }

        val combinedX = when {
            leftIris != null && rightIris != null -> (leftIris.x + rightIris.x) / 2f
            leftIris != null -> leftIris.x
            else -> rightIris!!.x
        }
        val combinedY = when {
            leftIris != null && rightIris != null -> (leftIris.y + rightIris.y) / 2f
            leftIris != null -> leftIris.y
            else -> rightIris!!.y
        }

        val sx = applyEma(combinedX, smoothedX).also { smoothedX = it }
        val sy = applyEma(combinedY, smoothedY).also { smoothedY = it }

        val candidate = classifyDirection(sx, sy)
        if (candidate == stableDirection) {
            pendingDirection = candidate
            pendingCount = 0
        } else if (candidate == pendingDirection) {
            pendingCount++
            if (pendingCount >= dwellFramesRequired) {
                stableDirection = candidate
                pendingCount = 0
            }
        } else {
            pendingDirection = candidate
            pendingCount = 1
            if (dwellFramesRequired <= 1) {
                stableDirection = candidate
                pendingCount = 0
            }
        }

        return EyeGazeEstimate(
            direction = stableDirection,
            quality = quality,
            leftEyeAvailable = leftOk,
            rightEyeAvailable = rightOk,
            normX = sx,
            normY = sy,
            timestampMs = timestampMs
        )
    }

    private fun classifyDirection(x: Float, y: Float): GazeDirection {
        // Check horizontal vs vertical dominance relative to calibrated center
        val dx = x - profile.centerX
        val dy = y - profile.centerY

        val isLeft = x <= profile.leftThresholdX
        val isRight = x >= profile.rightThresholdX
        val isUp = y <= profile.upThresholdY
        val isDown = y >= profile.downThresholdY

        val horizMag = if (isLeft || isRight) abs(dx) else 0f
        val vertMag = if (isUp || isDown) abs(dy) else 0f

        return when {
            horizMag == 0f && vertMag == 0f -> GazeDirection.CENTER
            horizMag >= vertMag -> if (isLeft) GazeDirection.LEFT else GazeDirection.RIGHT
            else -> if (isUp) GazeDirection.UP else GazeDirection.DOWN
        }
    }

    private fun applyEma(raw: Float, prev: Float?): Float {
        if (prev == null) return raw
        return smoothingAlpha * raw + (1f - smoothingAlpha) * prev
    }

    companion object {
        val DEFAULT_PROFILE = CalibratedGazeProfile(
            centerX = 0.50f,
            centerY = 0.50f,
            leftThresholdX = 0.42f,
            rightThresholdX = 0.58f,
            upThresholdY = 0.43f,
            downThresholdY = 0.57f,
            horizontalSeparation = 0.16f,
            verticalSeparation = 0.14f,
            quality = GazeQuality.FAIR
        )
    }
}
