package com.blinkchallenge.eyeopenness

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class EyeOpennessAnalyzerTest {

    @Test
    fun `computes eye aspect ratio from contour coordinates`() {
        val analyzer = EyeOpennessAnalyzer()
        // Oval-like eye contour: width 40, central height 12 -> EAR ~ 0.30
        val coords = listOf(
            0f to 10f,
            10f to 5f,
            20f to 4f,
            30f to 5f,
            40f to 10f,
            30f to 15f,
            20f to 16f,
            10f to 15f
        )
        val ear = analyzer.computeEarFromCoordinates(coords)
        assertNotNull(ear)
        assertEquals(0.30f, ear!!, 0.02f)
    }

    @Test
    fun `returns null EAR when contour is missing or too narrow`() {
        val analyzer = EyeOpennessAnalyzer()
        assertNull(analyzer.computeEarFromCoordinates(null))
        assertNull(analyzer.computeEarFromCoordinates(listOf(0f to 0f, 5f to 2f)))
    }

    @Test
    fun `computes separate smoothed left right openness and symmetry difference`() {
        val analyzer = EyeOpennessAnalyzer(smoothingAlpha = 1.0f, stabilityWindowSize = 3)
        val m1 = analyzer.process(
            leftProbability = 0.85f,
            rightProbability = 0.75f,
            leftEar = 0.34f,
            rightEar = 0.30f,
            quality = MeasurementQuality.GOOD,
            timestampMs = 100L
        )
        assertNotNull(m1)
        assertTrue(m1!!.leftOpennessIndex > m1.rightOpennessIndex)
        assertEquals(
            kotlin.math.abs(m1.leftOpennessIndex - m1.rightOpennessIndex),
            m1.symmetryDifference,
            0.2f
        )
        assertFalse(m1.isStable)

        analyzer.process(0.85f, 0.75f, 0.34f, 0.30f, MeasurementQuality.GOOD, 140L)
        val m3 = analyzer.process(0.85f, 0.75f, 0.34f, 0.30f, MeasurementQuality.GOOD, 180L)
        assertTrue(m3!!.isStable)
    }

    @Test
    fun `handles missing probabilities gracefully when EAR is unavailable`() {
        val analyzer = EyeOpennessAnalyzer()
        val missing = analyzer.process(null, 0.8f, null, null, MeasurementQuality.FAIR, 100L)
        assertNull(missing)
    }

    @Test
    fun `guided calibration progresses through all stages and produces summary`() {
        val calibration = EyeOpennessCalibration(
            positionStableFramesRequired = 2,
            naturalSamplesRequired = 3,
            maxSamplesRequired = 3,
            stageTimeoutMs = 10000L
        )
        val analyzer = EyeOpennessAnalyzer(smoothingAlpha = 1.0f, stabilityWindowSize = 2)

        calibration.start(0L)
        assertEquals(CalibrationStage.FACE_POSITION, calibration.getStage())

        var ts = 50L
        // 2 frames for FACE_POSITION
        repeat(2) {
            val m = analyzer.process(0.8f, 0.78f, 0.28f, 0.27f, MeasurementQuality.GOOD, ts)
            ts += 50L
            assertFalse(calibration.onMeasurement(m, facePositioned = true, nowMs = ts))
        }
        assertEquals(CalibrationStage.NATURAL_BASELINE, calibration.getStage())

        // 3 frames for NATURAL_BASELINE
        repeat(3) {
            val m = analyzer.process(0.8f, 0.78f, 0.28f, 0.27f, MeasurementQuality.GOOD, ts)
            ts += 50L
            assertFalse(calibration.onMeasurement(m, facePositioned = true, nowMs = ts))
        }
        assertEquals(CalibrationStage.COMFORTABLE_MAX, calibration.getStage())

        // 3 frames for COMFORTABLE_MAX
        var completed = false
        repeat(3) {
            val m = analyzer.process(0.95f, 0.92f, 0.38f, 0.36f, MeasurementQuality.GOOD, ts)
            ts += 50L
            completed = calibration.onMeasurement(m, facePositioned = true, nowMs = ts)
        }
        assertTrue(completed)
        assertEquals(CalibrationStage.COMPLETED, calibration.getStage())

        val summary = calibration.getSummary()
        assertNotNull(summary)
        assertTrue(summary!!.comfortableMax > summary.naturalBaseline)
        assertTrue(summary.maxLeft >= summary.maxRight)
    }

    @Test
    fun `calibration fails cleanly on stage timeout`() {
        val calibration = EyeOpennessCalibration(stageTimeoutMs = 500L)
        calibration.start(1000L)
        val timedOut = calibration.onMeasurement(null, facePositioned = false, nowMs = 1600L)
        assertTrue(timedOut)
        assertEquals(CalibrationStage.FAILED, calibration.getStage())
    }
}
