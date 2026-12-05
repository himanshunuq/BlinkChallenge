package com.blinkchallenge.eyeshape

import com.blinkchallenge.eyeopenness.EyePoint
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class EyeShapeAnalyzerTest {

    private fun buildEyeContour(
        centerX: Float,
        centerY: Float,
        width: Float,
        height: Float,
        lateralDeltaY: Float = 0f,
        isLeftEye: Boolean
    ): List<EyePoint> {
        val halfW = width / 2f
        val halfH = height / 2f
        val leftDelta = if (isLeftEye) 0f else lateralDeltaY
        val rightDelta = if (isLeftEye) lateralDeltaY else 0f
        return listOf(
            EyePoint(centerX - halfW, centerY + leftDelta),
            EyePoint(centerX - halfW * 0.6f, centerY - halfH * 0.7f),
            EyePoint(centerX - halfW * 0.25f, centerY - halfH),
            EyePoint(centerX + halfW * 0.25f, centerY - halfH),
            EyePoint(centerX + halfW * 0.6f, centerY - halfH * 0.7f),
            EyePoint(centerX + halfW, centerY + rightDelta),
            EyePoint(centerX + halfW * 0.6f, centerY + halfH * 0.7f),
            EyePoint(centerX + halfW * 0.25f, centerY + halfH),
            EyePoint(centerX - halfW * 0.25f, centerY + halfH),
            EyePoint(centerX - halfW * 0.6f, centerY + halfH * 0.7f)
        )
    }

    @Test
    fun `classifies almond eye with neutral tilt`() {
        val analyzer = EyeShapeAnalyzer()
        val left = buildEyeContour(220f, 150f, width = 60f, height = 16f, isLeftEye = true)
        val right = buildEyeContour(100f, 150f, width = 60f, height = 16f, isLeftEye = false)

        val result = analyzer.analyze(
            leftEyeContour = left,
            rightEyeContour = right,
            leftEyeOpenProbability = 0.90f,
            rightEyeOpenProbability = 0.88f,
            headEulerAngleX = 0f,
            headEulerAngleY = 0f,
            headEulerAngleZ = 0f,
            averageLuma = 120f
        )

        assertTrue(result.isReliable)
        assertEquals("Almond", result.primaryShape)
        assertTrue(result.secondaryCharacteristics.isEmpty())
        assertEquals("good", result.imageQuality)
    }

    @Test
    fun `classifies round upturned eyes`() {
        val analyzer = EyeShapeAnalyzer()
        // Negative lateralDeltaY moves outer corner higher in image coordinates -> Upturned
        val left = buildEyeContour(220f, 150f, width = 50f, height = 20f, lateralDeltaY = -6f, isLeftEye = true)
        val right = buildEyeContour(100f, 150f, width = 50f, height = 20f, lateralDeltaY = -6f, isLeftEye = false)

        val result = analyzer.analyze(
            leftEyeContour = left,
            rightEyeContour = right,
            leftEyeOpenProbability = 0.92f,
            rightEyeOpenProbability = 0.91f,
            headEulerAngleX = 1f,
            headEulerAngleY = -2f,
            headEulerAngleZ = 0f,
            averageLuma = 110f
        )

        assertTrue(result.isReliable)
        assertEquals("Round", result.primaryShape)
        assertTrue(result.secondaryCharacteristics.contains("Upturned"))
    }

    @Test
    fun `returns unable to determine reliably when head is angled`() {
        val analyzer = EyeShapeAnalyzer()
        val left = buildEyeContour(220f, 150f, width = 60f, height = 16f, isLeftEye = true)
        val right = buildEyeContour(100f, 150f, width = 60f, height = 16f, isLeftEye = false)

        val result = analyzer.analyze(
            leftEyeContour = left,
            rightEyeContour = right,
            leftEyeOpenProbability = 0.90f,
            rightEyeOpenProbability = 0.90f,
            headEulerAngleX = 0f,
            headEulerAngleY = 18f,
            headEulerAngleZ = 0f,
            averageLuma = 110f
        )

        assertFalse(result.isReliable)
        assertEquals("Unable to determine reliably", result.primaryShape)
    }

    @Test
    fun `returns unable to determine reliably when eyes are closed`() {
        val analyzer = EyeShapeAnalyzer()
        val left = buildEyeContour(220f, 150f, width = 60f, height = 16f, isLeftEye = true)
        val right = buildEyeContour(100f, 150f, width = 60f, height = 16f, isLeftEye = false)

        val result = analyzer.analyze(
            leftEyeContour = left,
            rightEyeContour = right,
            leftEyeOpenProbability = 0.15f,
            rightEyeOpenProbability = 0.20f,
            headEulerAngleX = 0f,
            headEulerAngleY = 0f,
            headEulerAngleZ = 0f,
            averageLuma = 110f
        )

        assertFalse(result.isReliable)
        assertEquals("Unable to determine reliably", result.primaryShape)
    }
}
