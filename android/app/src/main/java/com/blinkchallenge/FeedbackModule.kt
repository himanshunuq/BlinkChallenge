package com.blinkchallenge

import android.media.AudioManager
import android.media.ToneGenerator
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/**
 * Lightweight offline sound-cue module for blink and countdown feedback.
 */
class FeedbackModule(
    reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {

    private var toneGenerator: ToneGenerator? = null

    override fun getName(): String = NAME

    @ReactMethod
    fun playBlinkCue() {
        playTone(ToneGenerator.TONE_PROP_BEEP, 45)
    }

    @ReactMethod
    fun playCompleteCue() {
        playTone(ToneGenerator.TONE_PROP_ACK, 120)
    }

    @ReactMethod
    fun playCountdownTick() {
        playTone(ToneGenerator.TONE_PROP_BEEP2, 60)
    }

    private fun playTone(toneType: Int, durationMs: Int) {
        try {
            if (toneGenerator == null) {
                toneGenerator = ToneGenerator(AudioManager.STREAM_MUSIC, 45)
            }
            toneGenerator?.startTone(toneType, durationMs)
        } catch (_: Exception) {
            // Audio hardware may be unavailable on emulators or restricted audio modes
        }
    }

    override fun invalidate() {
        try {
            toneGenerator?.release()
            toneGenerator = null
        } catch (_: Exception) {
            // Safe cleanup
        }
        super.invalidate()
    }

    companion object {
        const val NAME = "FeedbackModule"
    }
}
