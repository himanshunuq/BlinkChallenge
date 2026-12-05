package com.blinkchallenge.eyeopenness

import android.graphics.PointF
import kotlin.math.abs
import kotlin.math.hypot

data class EyePoint(val x: Float, val y: Float)

/**
 * Computes smoothed left/right Eye Openness Index (0-100), Eye Aspect Ratio (EAR) from
 * ML Kit eye contour points, and bilateral symmetry difference.
 *
 * Designed as a pure-Kotlin class for deterministic unit testing without CameraX.
 */
class EyeOpennessAnalyzer(
    private val smoothingAlpha: Float = 0.35f,
    private val stabilityWindowSize: Int = 8,
    private val maxStabilitySpread: Float = 9.0f
) {
    private var smoothedLeft: Float? = null
    private var smoothedRight: Float? = null
    private var lastTimestampMs: Long = Long.MIN_VALUE

    private val recentLeft = ArrayDeque<Float>()
    private val recentRight = ArrayDeque<Float>()

    @Synchronized
    fun reset() {
        smoothedLeft = null
        smoothedRight = null
        lastTimestampMs = Long.MIN_VALUE
        recentLeft.clear()
        recentRight.clear()
    }

    /**
     * Computes Eye Aspect Ratio (EAR = verticalOpening / horizontalWidth) from eye contour points.
     * Returns null if contour points are missing or too narrow to be reliable.
     */
    fun computeEarFromContour(points: List<PointF>?): Float? {
        if (points == null) return null
        return computeEarFromEyePoints(points.map { EyePoint(it.x, it.y) })
    }

    /**
     * Computes Eye Aspect Ratio (EAR = verticalOpening / horizontalWidth) from pure-Kotlin [EyePoint]s.
     */
    fun computeEarFromEyePoints(points: List<EyePoint>?): Float? {
        if (points == null || points.size < 8) return null

        var minX = Float.MAX_VALUE
        var maxX = -Float.MAX_VALUE
        for (pt in points) {
            if (pt.x < minX) minX = pt.x
            if (pt.x > maxX) maxX = pt.x
        }
        val width = maxX - minX
        if (width < 10f) return null

        // Sample points in the central 55% horizontally to avoid corner pinch distortion
        val leftBound = minX + width * 0.22f
        val rightBound = maxX - width * 0.22f

        var minY = Float.MAX_VALUE
        var maxY = -Float.MAX_VALUE
        var centerCount = 0
        for (pt in points) {
            if (pt.x in leftBound..rightBound) {
                if (pt.y < minY) minY = pt.y
                if (pt.y > maxY) maxY = pt.y
                centerCount++
            }
        }

        if (centerCount < 2) {
            for (pt in points) {
                if (pt.y < minY) minY = pt.y
                if (pt.y > maxY) maxY = pt.y
            }
        }

        val height = (maxY - minY).coerceAtLeast(0f)
        return (height / width).coerceIn(0f, 1f)
    }

    /**
     * Convenience overload for unit tests using raw (x, y) coordinate pairs.
     */
    fun computeEarFromCoordinates(coords: List<Pair<Float, Float>>?): Float? {
        if (coords == null) return null
        return computeEarFromEyePoints(coords.map { EyePoint(it.first, it.second) })
    }

    /**
     * Processes eye probabilities and optional EAR values for a single frame.
     * Returns null if neither probability nor EAR is available for both eyes.
     */
    @Synchronized
    fun process(
        leftProbability: Float?,
        rightProbability: Float?,
        leftEar: Float?,
        rightEar: Float?,
        quality: MeasurementQuality,
        timestampMs: Long
    ): EyeOpennessMeasurement? {
        if (lastTimestampMs != Long.MIN_VALUE && timestampMs <= lastTimestampMs) {
            return null
        }
        lastTimestampMs = timestampMs

        val rawLeft = combineOpennessIndex(leftProbability, leftEar) ?: return null
        val rawRight = combineOpennessIndex(rightProbability, rightEar) ?: return null

        val nextLeft = applyEma(rawLeft, smoothedLeft).also { smoothedLeft = it }
        val nextRight = applyEma(rawRight, smoothedRight).also { smoothedRight = it }

        pushWindow(recentLeft, nextLeft)
        pushWindow(recentRight, nextRight)

        val isStable = quality != MeasurementQuality.POOR &&
            recentLeft.size >= stabilityWindowSize &&
            isWindowStable(recentLeft) &&
            isWindowStable(recentRight)

        val roundedLeft = roundOneDecimal(nextLeft)
        val roundedRight = roundOneDecimal(nextRight)
        val diff = roundOneDecimal(abs(roundedLeft - roundedRight))

        return EyeOpennessMeasurement(
            leftOpennessIndex = roundedLeft,
            rightOpennessIndex = roundedRight,
            symmetryDifference = diff,
            leftProbability = leftProbability?.takeIf { it in 0f..1f },
            rightProbability = rightProbability?.takeIf { it in 0f..1f },
            leftEar = leftEar?.let { (kotlin.math.round(it * 1000f) / 1000f) },
            rightEar = rightEar?.let { (kotlin.math.round(it * 1000f) / 1000f) },
            isStable = isStable,
            quality = quality,
            timestampMs = timestampMs
        )
    }

    private fun combineOpennessIndex(probability: Float?, ear: Float?): Float? {
        val validProb = probability?.takeIf { !it.isNaN() && it in 0f..1f }
        val validEar = ear?.takeIf { !it.isNaN() && it in 0f..1f }

        val earScore = validEar?.let { normalizeEarToIndex(it) }
        val probScore = validProb?.times(100f)

        return when {
            earScore != null && probScore != null -> 0.55f * earScore + 0.45f * probScore
            earScore != null -> earScore
            probScore != null -> probScore
            else -> null
        }
    }

    private fun normalizeEarToIndex(ear: Float): Float {
        // Typical closed EAR ~0.08, comfortable wide open EAR ~0.40
        val normalized = (ear - 0.08f) / (0.40f - 0.08f)
        return (normalized.coerceIn(0f, 1f)) * 100f
    }

    private fun applyEma(raw: Float, prev: Float?): Float {
        if (prev == null) return raw
        return smoothingAlpha * raw + (1f - smoothingAlpha) * prev
    }

    private fun pushWindow(queue: ArrayDeque<Float>, value: Float) {
        queue.addLast(value)
        while (queue.size > stabilityWindowSize) {
            queue.removeFirst()
        }
    }

    private fun isWindowStable(queue: ArrayDeque<Float>): Boolean {
        if (queue.isEmpty()) return false
        var minVal = Float.MAX_VALUE
        var maxVal = -Float.MAX_VALUE
        for (v in queue) {
            if (v < minVal) minVal = v
            if (v > maxVal) maxVal = v
        }
        return (maxVal - minVal) <= maxStabilitySpread
    }

    private fun roundOneDecimal(value: Float): Float {
        return kotlin.math.round(value * 10f) / 10f
    }

    companion object {
        fun distance(a: PointF, b: PointF): Float = hypot(a.x - b.x, a.y - b.y)
    }
}
