package com.blinkchallenge.eyeopenness

import kotlin.math.abs
import kotlin.math.round

/**
 * Guided 4-step calibration state machine for Eye Openness & Symmetry measurement:
 * 1. FACE_POSITION -> 2. NATURAL_BASELINE -> 3. COMFORTABLE_MAX -> 4. COMPLETED (or FAILED).
 */
class EyeOpennessCalibration(
    private val positionStableFramesRequired: Int = 5,
    private val naturalSamplesRequired: Int = 14,
    private val maxSamplesRequired: Int = 14,
    private val stageTimeoutMs: Long = 15000L
) {
    private var stage: CalibrationStage = CalibrationStage.IDLE
    private var stageStartedAtMs: Long = 0L

    private var positionGoodFrames: Int = 0
    private val naturalLeftSamples = mutableListOf<Float>()
    private val naturalRightSamples = mutableListOf<Float>()
    private val maxLeftSamples = mutableListOf<Float>()
    private val maxRightSamples = mutableListOf<Float>()

    private var lastQuality: MeasurementQuality = MeasurementQuality.FAIR
    private var summary: EyeOpennessCalibrationSummary? = null

    @Synchronized
    fun getStage(): CalibrationStage = stage

    @Synchronized
    fun getSummary(): EyeOpennessCalibrationSummary? = summary

    @Synchronized
    fun start(nowMs: Long) {
        reset()
        stage = CalibrationStage.FACE_POSITION
        stageStartedAtMs = nowMs
    }

    @Synchronized
    fun reset() {
        stage = CalibrationStage.IDLE
        stageStartedAtMs = 0L
        positionGoodFrames = 0
        naturalLeftSamples.clear()
        naturalRightSamples.clear()
        maxLeftSamples.clear()
        maxRightSamples.clear()
        lastQuality = MeasurementQuality.FAIR
        summary = null
    }

    @Synchronized
    fun getStageProgress(): Float {
        return when (stage) {
            CalibrationStage.IDLE -> 0f
            CalibrationStage.FACE_POSITION ->
                (positionGoodFrames.toFloat() / positionStableFramesRequired).coerceIn(0f, 1f)
            CalibrationStage.NATURAL_BASELINE ->
                (naturalLeftSamples.size.toFloat() / naturalSamplesRequired).coerceIn(0f, 1f)
            CalibrationStage.COMFORTABLE_MAX ->
                (maxLeftSamples.size.toFloat() / maxSamplesRequired).coerceIn(0f, 1f)
            CalibrationStage.COMPLETED -> 1f
            CalibrationStage.FAILED -> 0f
        }
    }

    /**
     * Advances calibration using the latest [EyeOpennessMeasurement] (or null if face/eyes lost).
     * Returns true if calibration just transitioned to COMPLETED or FAILED.
     */
    @Synchronized
    fun onMeasurement(
        measurement: EyeOpennessMeasurement?,
        facePositioned: Boolean,
        nowMs: Long
    ): Boolean {
        if (stage == CalibrationStage.IDLE ||
            stage == CalibrationStage.COMPLETED ||
            stage == CalibrationStage.FAILED
        ) {
            return false
        }

        if (stageStartedAtMs > 0L && (nowMs - stageStartedAtMs) > stageTimeoutMs) {
            stage = CalibrationStage.FAILED
            return true
        }

        if (measurement == null || !facePositioned || measurement.quality == MeasurementQuality.POOR) {
            if (stage == CalibrationStage.FACE_POSITION) {
                positionGoodFrames = 0
            }
            return false
        }

        lastQuality = measurement.quality

        when (stage) {
            CalibrationStage.FACE_POSITION -> {
                positionGoodFrames++
                if (positionGoodFrames >= positionStableFramesRequired) {
                    stage = CalibrationStage.NATURAL_BASELINE
                    stageStartedAtMs = nowMs
                }
            }

            CalibrationStage.NATURAL_BASELINE -> {
                naturalLeftSamples.add(measurement.leftOpennessIndex)
                naturalRightSamples.add(measurement.rightOpennessIndex)
                if (naturalLeftSamples.size >= naturalSamplesRequired) {
                    stage = CalibrationStage.COMFORTABLE_MAX
                    stageStartedAtMs = nowMs
                }
            }

            CalibrationStage.COMFORTABLE_MAX -> {
                maxLeftSamples.add(measurement.leftOpennessIndex)
                maxRightSamples.add(measurement.rightOpennessIndex)
                if (maxLeftSamples.size >= maxSamplesRequired) {
                    summary = buildSummary(nowMs)
                    stage = CalibrationStage.COMPLETED
                    return true
                }
            }

            else -> Unit
        }
        return false
    }

    private fun buildSummary(completedAtMs: Long): EyeOpennessCalibrationSummary {
        val natL = roundOne(naturalLeftSamples.average().toFloat())
        val natR = roundOne(naturalRightSamples.average().toFloat())
        val natOverall = roundOne((natL + natR) / 2f)

        // Use top-quartile average for comfortable maximum so brief blinks don't pull it down
        val maxL = roundOne(topQuartileAverage(maxLeftSamples))
        val maxR = roundOne(topQuartileAverage(maxRightSamples))
        val maxOverall = roundOne((maxL + maxR) / 2f)

        val diff = roundOne(abs(maxL - maxR))
        return EyeOpennessCalibrationSummary(
            naturalLeft = natL,
            naturalRight = natR,
            naturalBaseline = natOverall,
            maxLeft = maxL,
            maxRight = maxR,
            comfortableMax = maxOverall,
            symmetryDifference = diff,
            quality = lastQuality,
            sampleCount = naturalLeftSamples.size + maxLeftSamples.size,
            completedAtMs = completedAtMs
        )
    }

    private fun topQuartileAverage(samples: List<Float>): Float {
        if (samples.isEmpty()) return 0f
        val sorted = samples.sortedDescending()
        val takeCount = (sorted.size / 2).coerceAtLeast(1)
        return sorted.take(takeCount).average().toFloat()
    }

    private fun roundOne(v: Float): Float = round(v * 10f) / 10f
}
