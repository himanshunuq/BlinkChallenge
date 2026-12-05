package com.blinkchallenge

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.sin

/**
 * Offline synthesized arcade sound-effect module using Android [AudioTrack].
 * Generates playful, crisp PCM cues in memory with zero external audio assets.
 */
class FeedbackModule(
    reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {

    private val soundExecutor: ExecutorService = Executors.newSingleThreadExecutor()
    private var activeTrack: AudioTrack? = null

    private val blinkPopPcm: ShortArray by lazy { synthesizeBlinkPop() }
    private val countdownTickPcm: ShortArray by lazy { synthesizeCountdownTick() }
    private val completeFanfarePcm: ShortArray by lazy { synthesizeCompleteFanfare() }

    override fun getName(): String = NAME

    @ReactMethod
    fun playBlinkCue() {
        playPcm(blinkPopPcm)
    }

    @ReactMethod
    fun playCountdownTick() {
        playPcm(countdownTickPcm)
    }

    @ReactMethod
    fun playCompleteCue() {
        playPcm(completeFanfarePcm)
    }

    private fun playPcm(samples: ShortArray) {
        if (soundExecutor.isShutdown) return
        soundExecutor.execute {
            try {
                releaseActiveTrack()

                val bufferSizeBytes = samples.size * 2
                val attributes = AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_GAME)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build()

                val format = AudioFormat.Builder()
                    .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                    .setSampleRate(SAMPLE_RATE)
                    .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                    .build()

                val track = AudioTrack.Builder()
                    .setAudioAttributes(attributes)
                    .setAudioFormat(format)
                    .setTransferMode(AudioTrack.MODE_STATIC)
                    .setBufferSizeInBytes(bufferSizeBytes)
                    .build()

                track.write(samples, 0, samples.size)
                track.play()
                activeTrack = track
            } catch (_: Exception) {
                // Ignore audio playback errors on restricted or headless devices
            }
        }
    }

    private fun releaseActiveTrack() {
        try {
            activeTrack?.let { track ->
                if (track.playState == AudioTrack.PLAYSTATE_PLAYING) {
                    track.stop()
                }
                track.release()
            }
        } catch (_: Exception) {
            // Safe release
        } finally {
            activeTrack = null
        }
    }

    /**
     * Playful upward bubble-pop sweep (480 Hz -> 1080 Hz over 60 ms).
     */
    private fun synthesizeBlinkPop(): ShortArray {
        val durationSec = 0.060
        val count = (SAMPLE_RATE * durationSec).toInt()
        val out = ShortArray(count)
        var phase = 0.0
        for (i in 0 until count) {
            val t = i.toDouble() / count
            val freq = 480.0 + 600.0 * t * t
            phase += 2.0 * PI * freq / SAMPLE_RATE
            val attack = (i.toDouble() / (SAMPLE_RATE * 0.005)).coerceAtMost(1.0)
            val decay = exp(-5.5 * t)
            val sample = sin(phase) * attack * decay * 0.48
            out[i] = (sample * Short.MAX_VALUE).toInt().coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt()).toShort()
        }
        return out
    }

    /**
     * Crisp percussive tick (880 Hz -> 620 Hz over 45 ms).
     */
    private fun synthesizeCountdownTick(): ShortArray {
        val durationSec = 0.045
        val count = (SAMPLE_RATE * durationSec).toInt()
        val out = ShortArray(count)
        var phase = 0.0
        for (i in 0 until count) {
            val t = i.toDouble() / count
            val freq = 880.0 - 260.0 * t
            phase += 2.0 * PI * freq / SAMPLE_RATE
            val attack = (i.toDouble() / (SAMPLE_RATE * 0.003)).coerceAtMost(1.0)
            val decay = exp(-8.0 * t)
            val sample = sin(phase) * attack * decay * 0.42
            out[i] = (sample * Short.MAX_VALUE).toInt().coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt()).toShort()
        }
        return out
    }

    /**
     * Ascending 4-note arcade fanfare (C5 -> E5 -> G5 -> C6).
     */
    private fun synthesizeCompleteFanfare(): ShortArray {
        val notes = doubleArrayOf(523.25, 659.25, 783.99, 1046.50)
        val noteDurations = doubleArrayOf(0.075, 0.075, 0.075, 0.16)
        val totalSamples = noteDurations.sumOf { (it * SAMPLE_RATE).toInt() }
        val out = ShortArray(totalSamples)

        var offset = 0
        for (n in notes.indices) {
            val freq = notes[n]
            val count = (noteDurations[n] * SAMPLE_RATE).toInt()
            var phase = 0.0
            for (i in 0 until count) {
                val t = i.toDouble() / count
                phase += 2.0 * PI * freq / SAMPLE_RATE
                val attack = (i.toDouble() / (SAMPLE_RATE * 0.006)).coerceAtMost(1.0)
                val decay = exp(-4.2 * t)
                val fundamental = sin(phase)
                val harmonic = 0.25 * sin(phase * 2.0)
                val sample = (fundamental + harmonic) * attack * decay * 0.36
                out[offset + i] = (sample * Short.MAX_VALUE).toInt()
                    .coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt())
                    .toShort()
            }
            offset += count
        }
        return out
    }

    override fun invalidate() {
        soundExecutor.execute { releaseActiveTrack() }
        soundExecutor.shutdown()
        super.invalidate()
    }

    companion object {
        const val NAME = "FeedbackModule"
        private const val SAMPLE_RATE = 22050
    }
}
