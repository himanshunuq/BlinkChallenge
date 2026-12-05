package com.blinkchallenge.eyegaze

/**
 * Supported gaze directions. UNKNOWN is emitted whenever confidence is insufficient.
 */
enum class GazeDirection {
    CENTER,
    LEFT,
    RIGHT,
    UP,
    DOWN,
    UNKNOWN
}

enum class GazeQuality {
    GOOD,
    FAIR,
    POOR
}

enum class GazeCalibrationStage {
    IDLE,
    CAMERA_SETUP,
    CENTER,
    LEFT,
    RIGHT,
    UP,
    DOWN,
    COMPLETED,
    FAILED
}

/**
 * Normalized iris position inside an eye socket contour in [0, 1] x [0, 1].
 */
data class NormalizedIrisPosition(
    val x: Float,
    val y: Float
)

data class CalibratedGazeProfile(
    val centerX: Float,
    val centerY: Float,
    val leftThresholdX: Float,
    val rightThresholdX: Float,
    val upThresholdY: Float,
    val downThresholdY: Float,
    val horizontalSeparation: Float,
    val verticalSeparation: Float,
    val quality: GazeQuality
)

data class EyeGazeEstimate(
    val direction: GazeDirection,
    val quality: GazeQuality,
    val leftEyeAvailable: Boolean,
    val rightEyeAvailable: Boolean,
    val normX: Float,
    val normY: Float,
    val timestampMs: Long
)
