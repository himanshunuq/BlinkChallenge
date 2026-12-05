package com.blinkchallenge.eyegaze

import com.blinkchallenge.eyeopenness.EyePoint
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class EyeGazeAnalyzerTest {

    @Test
    fun `estimates iris position from synthetic dark pupil inside bright sclera`() {
        val analyzer = EyeGazeAnalyzer()
        val contour = listOf(
            EyePoint(20f, 30f),
            EyePoint(40f, 20f),
            EyePoint(60f, 20f),
            EyePoint(80f, 30f),
            EyePoint(60f, 40f),
            EyePoint(40f, 40f),
            EyePoint(30f, 24f),
            EyePoint(70f, 24f)
        )

        // Synthetic 100x60 luma image: bright sclera (210), dark iris centered around x=36, y=30 (left of center x=50)
        val iris = analyzer.estimateIrisInEye(contour, imageWidth = 100, imageHeight = 60) { x, y ->
            val dx = x - 36
            val dy = y - 30
            if (dx * dx + dy * dy <= 25) 25 else 210
        }

        assertNotNull(iris)
        assertTrue(iris!!.x < 0.40f)
        assertEquals(0.50f, iris.y, 0.12f)
    }

    @Test
    fun `returns null iris when eye contrast is too flat`() {
        val analyzer = EyeGazeAnalyzer()
        val contour = listOf(
            EyePoint(20f, 30f),
            EyePoint(40f, 20f),
            EyePoint(60f, 20f),
            EyePoint(80f, 30f),
            EyePoint(60f, 40f),
            EyePoint(40f, 40f),
            EyePoint(30f, 24f),
            EyePoint(70f, 24f)
        )
        val iris = analyzer.estimateIrisInEye(contour, 100, 60) { _, _ -> 100 }
        assertNull(iris)
    }

    @Test
    fun `classifies left right up down and center with hysteresis`() {
        val analyzer = EyeGazeAnalyzer(smoothingAlpha = 1.0f, dwellFramesRequired = 2)

        // Center
        analyzer.process(NormalizedIrisPosition(0.5f, 0.5f), NormalizedIrisPosition(0.5f, 0.5f), GazeQuality.GOOD, 100L)
        val center = analyzer.process(NormalizedIrisPosition(0.5f, 0.5f), NormalizedIrisPosition(0.5f, 0.5f), GazeQuality.GOOD, 140L)
        assertEquals(GazeDirection.CENTER, center.direction)

        // Single-frame glitch to LEFT must not immediately flicker
        val glitch = analyzer.process(NormalizedIrisPosition(0.30f, 0.5f), NormalizedIrisPosition(0.30f, 0.5f), GazeQuality.GOOD, 180L)
        assertEquals(GazeDirection.CENTER, glitch.direction)

        // Second consecutive LEFT frame commits
        val left = analyzer.process(NormalizedIrisPosition(0.30f, 0.5f), NormalizedIrisPosition(0.30f, 0.5f), GazeQuality.GOOD, 220L)
        assertEquals(GazeDirection.LEFT, left.direction)

        // UP
        analyzer.process(NormalizedIrisPosition(0.5f, 0.30f), NormalizedIrisPosition(0.5f, 0.30f), GazeQuality.GOOD, 260L)
        val up = analyzer.process(NormalizedIrisPosition(0.5f, 0.30f), NormalizedIrisPosition(0.5f, 0.30f), GazeQuality.GOOD, 300L)
        assertEquals(GazeDirection.UP, up.direction)

        // Lost / Poor quality emits UNKNOWN
        val lost = analyzer.process(null, null, GazeQuality.POOR, 340L)
        assertEquals(GazeDirection.UNKNOWN, lost.direction)
        assertFalse(lost.leftEyeAvailable)
        assertFalse(lost.rightEyeAvailable)
    }

    @Test
    fun `calibration validates 5-direction separation and builds profile`() {
        val cal = EyeGazeCalibration(setupFramesRequired = 2, samplesPerDirection = 2, stageTimeoutMs = 10000L)
        cal.start(0L)
        var t = 50L

        repeat(2) {
            cal.onSample(NormalizedIrisPosition(0.5f, 0.5f), true, GazeQuality.GOOD, 0f, 0f, t)
            t += 50L
        }
        assertEquals(GazeCalibrationStage.CENTER, cal.getStage())

        repeat(2) {
            cal.onSample(NormalizedIrisPosition(0.50f, 0.50f), true, GazeQuality.GOOD, 0f, 0f, t)
            t += 50L
        }
        assertEquals(GazeCalibrationStage.LEFT, cal.getStage())

        repeat(2) {
            cal.onSample(NormalizedIrisPosition(0.34f, 0.50f), true, GazeQuality.GOOD, 0f, 0f, t)
            t += 50L
        }
        assertEquals(GazeCalibrationStage.RIGHT, cal.getStage())

        repeat(2) {
            cal.onSample(NormalizedIrisPosition(0.66f, 0.50f), true, GazeQuality.GOOD, 0f, 0f, t)
            t += 50L
        }
        assertEquals(GazeCalibrationStage.UP, cal.getStage())

        repeat(2) {
            cal.onSample(NormalizedIrisPosition(0.50f, 0.36f), true, GazeQuality.GOOD, 0f, 0f, t)
            t += 50L
        }
        assertEquals(GazeCalibrationStage.DOWN, cal.getStage())

        var done = false
        repeat(2) {
            done = cal.onSample(NormalizedIrisPosition(0.50f, 0.64f), true, GazeQuality.GOOD, 0f, 0f, t)
            t += 50L
        }
        assertTrue(done)
        assertEquals(GazeCalibrationStage.COMPLETED, cal.getStage())
        assertNotNull(cal.getCalibratedProfile())
    }

    @Test
    fun `calibration fails when directional separation is insufficient`() {
        val cal = EyeGazeCalibration(setupFramesRequired = 1, samplesPerDirection = 1)
        cal.start(0L)
        cal.onSample(NormalizedIrisPosition(0.5f, 0.5f), true, GazeQuality.GOOD, 0f, 0f, 50L)
        cal.onSample(NormalizedIrisPosition(0.5f, 0.5f), true, GazeQuality.GOOD, 0f, 0f, 100L)
        cal.onSample(NormalizedIrisPosition(0.5f, 0.5f), true, GazeQuality.GOOD, 0f, 0f, 150L)
        cal.onSample(NormalizedIrisPosition(0.5f, 0.5f), true, GazeQuality.GOOD, 0f, 0f, 200L)
        cal.onSample(NormalizedIrisPosition(0.5f, 0.5f), true, GazeQuality.GOOD, 0f, 0f, 250L)
        val done = cal.onSample(NormalizedIrisPosition(0.5f, 0.5f), true, GazeQuality.GOOD, 0f, 0f, 300L)

        assertTrue(done)
        assertEquals(GazeCalibrationStage.FAILED, cal.getStage())
        assertNull(cal.getCalibratedProfile())
    }
}
