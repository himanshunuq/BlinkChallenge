package com.blinkchallenge.detection

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test

class BlinkDetectionEngineTest {

    private lateinit var engine: BlinkDetectionEngine

    @Before
    fun setUp() {
        engine = BlinkDetectionEngine(
            BlinkConfig(
                closeThreshold = 0.25f,
                openThreshold = 0.75f,
                minimumClosedDurationMs = 40L,
                maximumClosedDurationMs = 500L,
                minimumOpenDurationMs = 50L,
                smoothingAlpha = 1.0f
            )
        )
    }

    private fun primeOpenEyes(startMs: Long = 0L) {
        engine.processFrame(0.92f, 0.90f, startMs)
        val ready = engine.processFrame(0.91f, 0.92f, startMs + 60L)
        assertTrue(ready.isReadyForNextBlink)
        assertEquals(BlinkState.OPEN, ready.state)
    }

    @Test
    fun `open to closed transition goes through closing into closed`() {
        primeOpenEyes(0L)

        val closing = engine.processFrame(0.50f, 0.52f, 80L)
        assertEquals(BlinkState.CLOSING, closing.state)
        assertFalse(closing.blinkDetected)

        val closed = engine.processFrame(0.15f, 0.12f, 100L)
        assertEquals(BlinkState.CLOSED, closed.state)
        assertFalse(closed.blinkDetected)
    }

    @Test
    fun `closed to open transition completes valid blink through reopening`() {
        primeOpenEyes(0L)

        engine.processFrame(0.50f, 0.50f, 80L)
        engine.processFrame(0.10f, 0.10f, 100L)
        val reopening = engine.processFrame(0.55f, 0.52f, 160L)
        assertEquals(BlinkState.REOPENING, reopening.state)
        assertFalse(reopening.blinkDetected)

        val opened = engine.processFrame(0.90f, 0.91f, 190L)
        assertEquals(BlinkState.OPEN, opened.state)
        assertTrue(opened.blinkDetected)
        assertEquals(1, opened.totalBlinks)
    }

    @Test
    fun `single valid bilateral blink increments count exactly once`() {
        primeOpenEyes(0L)

        val r1 = engine.processFrame(0.45f, 0.48f, 80L)
        val r2 = engine.processFrame(0.12f, 0.14f, 100L)
        val r3 = engine.processFrame(0.10f, 0.11f, 150L)
        val r4 = engine.processFrame(0.88f, 0.89f, 180L)
        val r5 = engine.processFrame(0.92f, 0.93f, 210L)

        assertFalse(r1.blinkDetected)
        assertFalse(r2.blinkDetected)
        assertFalse(r3.blinkDetected)
        assertTrue(r4.blinkDetected)
        assertFalse(r5.blinkDetected)
        assertEquals(1, engine.getTotalBlinks())
    }

    @Test
    fun `long eye closure does not produce repeated or delayed blink counts`() {
        primeOpenEyes(0L)

        engine.processFrame(0.10f, 0.10f, 100L)
        engine.processFrame(0.08f, 0.09f, 350L)
        val timedOut = engine.processFrame(0.08f, 0.08f, 650L)
        assertFalse(timedOut.blinkDetected)
        assertEquals("prolonged_closure", timedOut.invalidationReason)

        // Eyes stay closed for more frames
        val stillClosed = engine.processFrame(0.05f, 0.05f, 800L)
        assertFalse(stillClosed.blinkDetected)

        // Finally reopen: must not count as a blink
        val reopened = engine.processFrame(0.92f, 0.94f, 900L)
        assertFalse(reopened.blinkDetected)
        assertEquals(0, engine.getTotalBlinks())
    }

    @Test
    fun `partial blink does not count`() {
        primeOpenEyes(0L)

        val closing = engine.processFrame(0.40f, 0.42f, 80L)
        assertEquals(BlinkState.CLOSING, closing.state)

        val reopened = engine.processFrame(0.85f, 0.87f, 140L)
        assertEquals(BlinkState.OPEN, reopened.state)
        assertFalse(reopened.blinkDetected)
        assertEquals(0, engine.getTotalBlinks())
    }

    @Test
    fun `closure shorter than minimumClosedDuration does not count`() {
        primeOpenEyes(0L)

        engine.processFrame(0.15f, 0.15f, 100L)
        val reopenedTooFast = engine.processFrame(0.90f, 0.90f, 125L) // 25ms < 40ms
        assertFalse(reopenedTooFast.blinkDetected)
        assertEquals("closure_too_short", reopenedTooFast.invalidationReason)
        assertEquals(0, engine.getTotalBlinks())
    }

    @Test
    fun `one eye wink does not count as standard blink`() {
        primeOpenEyes(0L)

        val wink1 = engine.processFrame(0.05f, 0.92f, 100L)
        assertFalse(wink1.blinkDetected)
        assertEquals("asymmetric_wink", wink1.invalidationReason)

        val wink2 = engine.processFrame(0.05f, 0.91f, 160L)
        assertFalse(wink2.blinkDetected)

        val reopened = engine.processFrame(0.90f, 0.92f, 220L)
        assertFalse(reopened.blinkDetected)
        assertEquals(0, engine.getTotalBlinks())
    }

    @Test
    fun `missing probability invalidates active blink cycle`() {
        primeOpenEyes(0L)

        engine.processFrame(0.10f, 0.10f, 100L)
        val missing = engine.processFrame(null, 0.12f, 140L)
        assertEquals(BlinkState.OPEN, missing.state)
        assertFalse(missing.blinkDetected)
        assertEquals("missing_eye_probabilities", missing.invalidationReason)

        // Immediate open frame after invalidation must not count the interrupted blink
        val reopened = engine.processFrame(0.90f, 0.90f, 180L)
        assertFalse(reopened.blinkDetected)
        assertEquals(0, engine.getTotalBlinks())
    }

    @Test
    fun `duplicate and non-monotonic frames are ignored`() {
        primeOpenEyes(0L)

        engine.processFrame(0.10f, 0.10f, 100L)
        val dup = engine.processFrame(0.90f, 0.90f, 100L)
        assertFalse(dup.blinkDetected)
        assertEquals("duplicate_or_non_monotonic_timestamp", dup.invalidationReason)
        assertEquals(BlinkState.CLOSED, dup.state)

        val outOfOrder = engine.processFrame(0.90f, 0.90f, 95L)
        assertFalse(outOfOrder.blinkDetected)
        assertEquals(BlinkState.CLOSED, outOfOrder.state)

        val validOpen = engine.processFrame(0.90f, 0.90f, 160L)
        assertTrue(validOpen.blinkDetected)
        assertEquals(1, engine.getTotalBlinks())
    }

    @Test
    fun `rapid consecutive blinks count accurately without double counting`() {
        primeOpenEyes(0L)

        // Blink 1
        engine.processFrame(0.10f, 0.12f, 100L)
        val blink1 = engine.processFrame(0.88f, 0.89f, 170L)
        assertTrue(blink1.blinkDetected)
        assertEquals(1, blink1.totalBlinks)

        // Maintain open for >= 50ms
        val openStable = engine.processFrame(0.90f, 0.90f, 225L)
        assertTrue(openStable.isReadyForNextBlink)

        // Blink 2
        engine.processFrame(0.12f, 0.14f, 250L)
        val blink2 = engine.processFrame(0.85f, 0.87f, 320L)
        assertTrue(blink2.blinkDetected)
        assertEquals(2, blink2.totalBlinks)
    }

    @Test
    fun `face tracking loss stops valid counting and resets state`() {
        primeOpenEyes(0L)

        engine.processFrame(0.10f, 0.10f, 100L, trackingId = 1)
        val lost = engine.onFaceLost(140L)
        assertEquals(BlinkState.OPEN, lost.state)
        assertFalse(lost.isReadyForNextBlink)

        val recover = engine.processFrame(0.90f, 0.90f, 180L, trackingId = 2)
        assertFalse(recover.blinkDetected)
        assertEquals(0, engine.getTotalBlinks())
    }

    @Test
    fun `interrupted detection cycle via tracking id change does not count`() {
        primeOpenEyes(0L)

        engine.processFrame(0.10f, 0.10f, 100L, trackingId = 10)
        // New face appears mid-blink
        val switchedFace = engine.processFrame(0.90f, 0.90f, 160L, trackingId = 11)
        assertFalse(switchedFace.blinkDetected)
        assertEquals(0, engine.getTotalBlinks())
    }

    @Test(expected = IllegalArgumentException::class)
    fun `invalid threshold configuration throws IllegalArgumentException`() {
        BlinkConfig(closeThreshold = 0.8f, openThreshold = 0.7f)
    }

    @Test(expected = IllegalArgumentException::class)
    fun `invalid duration configuration throws IllegalArgumentException`() {
        BlinkConfig(minimumClosedDurationMs = 200L, maximumClosedDurationMs = 100L)
    }

    @Test
    fun `exact threshold boundaries behave predictably`() {
        primeOpenEyes(0L)

        // Exactly at closeThreshold (0.25f) enters CLOSED
        val atClose = engine.processFrame(0.25f, 0.25f, 100L)
        assertEquals(BlinkState.CLOSED, atClose.state)

        // Exactly at openThreshold (0.75f) after exact minimumClosedDuration (40ms) counts blink
        val atOpen = engine.processFrame(0.75f, 0.75f, 140L)
        assertTrue(atOpen.blinkDetected)
        assertEquals(1, atOpen.totalBlinks)
    }

    @Test
    fun `calibration mode validates stability without counting blinks`() {
        for (i in 0..5) {
            val res = engine.processFrame(0.90f, 0.92f, i * 40L, countingEnabled = false)
            assertFalse(res.blinkDetected)
        }
        assertTrue(engine.isCalibrationStable())

        engine.processFrame(0.10f, 0.10f, 300L, countingEnabled = false)
        val open = engine.processFrame(0.90f, 0.90f, 360L, countingEnabled = false)
        assertFalse(open.blinkDetected)
        assertEquals(0, engine.getTotalBlinks())
    }

    @Test
    fun `production default config tracks rapid high speed blinks accurately`() {
        val fastEngine = BlinkDetectionEngine(BlinkConfig())
        fastEngine.processFrame(0.90f, 0.90f, 0L)
        fastEngine.processFrame(0.90f, 0.90f, 40L)

        // Rapid blink 1 (~30ms closure)
        fastEngine.processFrame(0.20f, 0.22f, 60L)
        val b1 = fastEngine.processFrame(0.88f, 0.86f, 95L)
        assertTrue(b1.blinkDetected)
        assertEquals(1, b1.totalBlinks)

        // Brief open >= 30ms then rapid blink 2
        fastEngine.processFrame(0.88f, 0.90f, 130L)
        fastEngine.processFrame(0.18f, 0.20f, 150L)
        val b2 = fastEngine.processFrame(0.85f, 0.87f, 185L)
        assertTrue(b2.blinkDetected)
        assertEquals(2, b2.totalBlinks)
    }
}
