package com.blinkchallenge.eyeopenness

/**
 * Calibration stages for the guided Eye Openness & Symmetry test.
 */
enum class CalibrationStage {
    IDLE,
    FACE_POSITION,
    NATURAL_BASELINE,
    COMFORTABLE_MAX,
    COMPLETED,
    FAILED
}

/**
 * Measurement quality level based on face framing, lighting, and temporal stability.
 */
enum class MeasurementQuality(val label: String) {
    GOOD("good"),
    FAIR("fair"),
    POOR("poor")
}

/**
 * Real-time smoothed eye openness & symmetry measurement produced by [EyeOpennessAnalyzer].
 */
data class EyeOpennessMeasurement(
    val leftOpennessIndex: Float,
    val rightOpennessIndex: Float,
    val symmetryDifference: Float,
    val leftProbability: Float?,
    val rightProbability: Float?,
    val leftEar: Float?,
    val rightEar: Float?,
    val isStable: Boolean,
    val quality: MeasurementQuality,
    val timestampMs: Long
)

/**
 * Final summary produced when [EyeOpennessCalibration] completes.
 */
data class EyeOpennessCalibrationSummary(
    val naturalLeft: Float,
    val naturalRight: Float,
    val naturalBaseline: Float,
    val maxLeft: Float,
    val maxRight: Float,
    val comfortableMax: Float,
    val symmetryDifference: Float,
    val quality: MeasurementQuality,
    val sampleCount: Int,
    val completedAtMs: Long
)
