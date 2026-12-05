package com.blinkchallenge.eyeshape

import com.blinkchallenge.eyeopenness.EyePoint
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.round
import kotlin.math.sin

/**
 * Pure-Kotlin geometric eye shape analyzer operating on ML Kit eye contours and head pose.
 *
 * Only classifies traits reliably observable from 2D palpebral contours (Almond/Round aspect
 * ratio and Upturned/Downturned canthal tilt). Returns "Unable to determine reliably" when
 * pose, lighting, or eye openness is insufficient rather than guessing.
 */
class EyeShapeAnalyzer {

    fun analyze(
        leftEyeContour: List<EyePoint>?,
        rightEyeContour: List<EyePoint>?,
        leftEyeOpenProbability: Float?,
        rightEyeOpenProbability: Float?,
        headEulerAngleX: Float,
        headEulerAngleY: Float,
        headEulerAngleZ: Float,
        averageLuma: Float = 128f
    ): EyeShapeAnalysisResult {
        if (averageLuma < MIN_LUMA) {
            return uncertainResult(
                quality = "poor",
                explanation = "Image lighting is too dark to observe eye contours reliably."
            )
        }

        if (abs(headEulerAngleY) > MAX_YAW_DEG || abs(headEulerAngleX) > MAX_PITCH_DEG) {
            return uncertainResult(
                quality = "poor",
                explanation = "Face is angled away from the camera. Please look straight ahead with a neutral expression."
            )
        }

        if (abs(headEulerAngleZ) > MAX_ROLL_DEG) {
            return uncertainResult(
                quality = "fair",
                explanation = "Head is tilted too far sideways. Keep your head level and retry."
            )
        }

        if (leftEyeContour == null || leftEyeContour.size < MIN_CONTOUR_POINTS ||
            rightEyeContour == null || rightEyeContour.size < MIN_CONTOUR_POINTS
        ) {
            return uncertainResult(
                quality = "poor",
                explanation = "Both eyes could not be clearly outlined. Ensure glasses glare or hair is not blocking your eyes."
            )
        }

        if ((leftEyeOpenProbability != null && leftEyeOpenProbability < MIN_OPEN_PROB) ||
            (rightEyeOpenProbability != null && rightEyeOpenProbability < MIN_OPEN_PROB)
        ) {
            return uncertainResult(
                quality = "fair",
                explanation = "Eyes appear partially closed or mid-blink. Please capture with eyes naturally open."
            )
        }

        val leftMetrics = computeEyeMetrics(
            contour = leftEyeContour,
            isLeftEye = true,
            rollDegrees = headEulerAngleZ,
            openProbability = leftEyeOpenProbability
        )
        val rightMetrics = computeEyeMetrics(
            contour = rightEyeContour,
            isLeftEye = false,
            rollDegrees = headEulerAngleZ,
            openProbability = rightEyeOpenProbability
        )

        if (leftMetrics == null || rightMetrics == null) {
            return uncertainResult(
                quality = "poor",
                explanation = "Eye region is too small or blurry. Move slightly closer to the camera."
            )
        }

        val avgEar = (leftMetrics.aspectRatio + rightMetrics.aspectRatio) / 2f
        if (avgEar < MIN_OBSERVABLE_EAR) {
            return uncertainResult(
                quality = "fair",
                explanation = "Visible eye opening is too narrow to classify eye shape reliably."
            )
        }

        val leftLabel = classifySingleEye(leftMetrics)
        val rightLabel = classifySingleEye(rightMetrics)

        val baseShape = if (avgEar >= ROUND_EAR_THRESHOLD) {
            EyeShapeCategory.ROUND.displayName
        } else {
            EyeShapeCategory.ALMOND.displayName
        }

        val avgTilt = (leftMetrics.canthalTiltDegrees + rightMetrics.canthalTiltDegrees) / 2f
        val secondary = mutableListOf<String>()
        if (avgTilt >= UPTURNED_TILT_DEG) {
            secondary.add(EyeShapeCategory.UPTURNED.displayName)
        } else if (avgTilt <= DOWNTURNED_TILT_DEG) {
            secondary.add(EyeShapeCategory.DOWNTURNED.displayName)
        }

        val earDiff = abs(leftMetrics.aspectRatio - rightMetrics.aspectRatio)
        val asymmetryNote = if (earDiff > 0.04f) {
            " Slight left-right aspect ratio difference (${roundThree(earDiff)}) was observed."
        } else {
            " Left and right eye proportions are closely balanced."
        }

        val quality = if (abs(headEulerAngleY) <= 5f && abs(headEulerAngleX) <= 5f && averageLuma >= 60f) {
            "good"
        } else {
            "fair"
        }

        val explanation = buildString {
            append("Measured average eye aspect ratio of ${roundThree(avgEar)} ")
            append(
                if (baseShape == EyeShapeCategory.ROUND.displayName) {
                    "(taller vertical opening relative to width, consistent with Round proportions)"
                } else {
                    "(balanced horizontal-to-vertical ratio, consistent with Almond proportions)"
                }
            )
            if (secondary.isNotEmpty()) {
                append(" with an outer-corner tilt of ${roundOne(avgTilt)}° (${secondary.joinToString(", ")}).")
            } else {
                append(" with a neutral horizontal corner alignment (${roundOne(avgTilt)}°).")
            }
            append(asymmetryNote)
        }

        return EyeShapeAnalysisResult(
            isReliable = true,
            primaryShape = baseShape,
            secondaryCharacteristics = secondary,
            leftEyeResult = leftLabel,
            rightEyeResult = rightLabel,
            imageQuality = quality,
            explanation = explanation,
            limitationNote = LIMITATION_NOTE,
            leftMetrics = leftMetrics,
            rightMetrics = rightMetrics
        )
    }

    private fun computeEyeMetrics(
        contour: List<EyePoint>,
        isLeftEye: Boolean,
        rollDegrees: Float,
        openProbability: Float?
    ): EyeGeometricMetrics? {
        // Rotate contour points by -rollDegrees around centroid to compensate head roll
        val cx = contour.map { it.x }.average().toFloat()
        val cy = contour.map { it.y }.average().toFloat()
        val rad = Math.toRadians(-rollDegrees.toDouble())
        val cosA = cos(rad).toFloat()
        val sinA = sin(rad).toFloat()

        val aligned = contour.map { pt ->
            val dx = pt.x - cx
            val dy = pt.y - cy
            EyePoint(
                x = dx * cosA - dy * sinA + cx,
                y = dx * sinA + dy * cosA + cy
            )
        }

        val leftCorner = aligned.minByOrNull { it.x } ?: return null
        val rightCorner = aligned.maxByOrNull { it.x } ?: return null

        val width = hypot(rightCorner.x - leftCorner.x, rightCorner.y - leftCorner.y)
        if (width < MIN_EYE_WIDTH_PX) return null

        val minX = leftCorner.x
        val maxX = rightCorner.x
        val span = maxX - minX
        val centralMinX = minX + span * 0.22f
        val centralMaxX = maxX - span * 0.22f

        var minY = Float.MAX_VALUE
        var maxY = -Float.MAX_VALUE
        for (pt in aligned) {
            if (pt.x in centralMinX..centralMaxX) {
                if (pt.y < minY) minY = pt.y
                if (pt.y > maxY) maxY = pt.y
            }
        }
        if (minY == Float.MAX_VALUE) return null

        val height = (maxY - minY).coerceAtLeast(0f)
        val ear = (height / width).coerceIn(0f, 1f)

        // Positive tilt = outer (lateral) corner higher (smaller Y in image coords) than inner (medial) corner.
        // In front-facing image coordinates:
        // Subject's LEFT eye is on the right side of image (medial = leftCorner, lateral = rightCorner).
        // Subject's RIGHT eye is on the left side of image (lateral = leftCorner, medial = rightCorner).
        val (medial, lateral) = if (isLeftEye) {
            leftCorner to rightCorner
        } else {
            rightCorner to leftCorner
        }

        val dx = abs(lateral.x - medial.x).coerceAtLeast(1f)
        val dyUpward = medial.y - lateral.y // positive when lateral corner is higher in image
        val tiltDegrees = Math.toDegrees(atan2(dyUpward.toDouble(), dx.toDouble())).toFloat()

        return EyeGeometricMetrics(
            aspectRatio = roundThree(ear),
            canthalTiltDegrees = roundOne(tiltDegrees),
            widthPx = roundOne(width),
            heightPx = roundOne(height),
            openProbability = openProbability
        )
    }

    private fun classifySingleEye(metrics: EyeGeometricMetrics): String {
        val base = if (metrics.aspectRatio >= ROUND_EAR_THRESHOLD) {
            EyeShapeCategory.ROUND.displayName
        } else {
            EyeShapeCategory.ALMOND.displayName
        }
        return when {
            metrics.canthalTiltDegrees >= UPTURNED_TILT_DEG ->
                "$base + ${EyeShapeCategory.UPTURNED.displayName}"
            metrics.canthalTiltDegrees <= DOWNTURNED_TILT_DEG ->
                "$base + ${EyeShapeCategory.DOWNTURNED.displayName}"
            else -> base
        }
    }

    private fun uncertainResult(quality: String, explanation: String): EyeShapeAnalysisResult {
        return EyeShapeAnalysisResult(
            isReliable = false,
            primaryShape = EyeShapeCategory.UNCERTAIN.displayName,
            secondaryCharacteristics = emptyList(),
            leftEyeResult = EyeShapeCategory.UNCERTAIN.displayName,
            rightEyeResult = EyeShapeCategory.UNCERTAIN.displayName,
            imageQuality = quality,
            explanation = explanation,
            limitationNote = LIMITATION_NOTE,
            leftMetrics = null,
            rightMetrics = null
        )
    }

    private fun roundOne(v: Float): Float = round(v * 10f) / 10f
    private fun roundThree(v: Float): Float = round(v * 1000f) / 1000f

    companion object {
        private const val MIN_LUMA = 38f
        private const val MAX_YAW_DEG = 10f
        private const val MAX_PITCH_DEG = 10f
        private const val MAX_ROLL_DEG = 12f
        private const val MIN_CONTOUR_POINTS = 10
        private const val MIN_OPEN_PROB = 0.65f
        private const val MIN_EYE_WIDTH_PX = 18f
        private const val MIN_OBSERVABLE_EAR = 0.16f
        private const val ROUND_EAR_THRESHOLD = 0.34f
        private const val UPTURNED_TILT_DEG = 4.0f
        private const val DOWNTURNED_TILT_DEG = -4.0f

        const val LIMITATION_NOTE =
            "2D ML Kit contours reliably measure eye aspect ratio (Almond/Round) and canthal tilt (Upturned/Downturned). Eyelid crease (Monolid/Hooded) and orbital depth (Deep-set/Protruding) require a dedicated validated crease/depth model and are not guessed from landmarks alone."
    }
}
