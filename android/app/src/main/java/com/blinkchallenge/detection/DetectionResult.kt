package com.blinkchallenge.detection

/**
 * High-level face and framing status emitted to React Native UI.
 */
enum class FaceQualityStatus(val eventType: String, val detail: String) {
    FACE_DETECTED("faceDetected", "Face detected"),
    FACE_LOST("faceLost", "Searching for face..."),
    FACE_NOT_CENTERED("faceNotCentered", "Move your face to the center"),
    FACE_TOO_FAR("faceNotCentered", "Move closer to camera"),
    MULTIPLE_FACES("faceLost", "Only one face should be in frame"),
    LOW_LIGHT("lowLight", "Improve lighting"),
    DETECTION_UNAVAILABLE("detectionUnavailable", "Eye tracking unavailable")
}

/**
 * Output of processing a single frame through [BlinkDetectionEngine].
 */
data class DetectionResult(
    val state: BlinkState,
    val blinkDetected: Boolean,
    val totalBlinks: Int,
    val timestampMs: Long,
    val leftEyeOpenProbability: Float?,
    val rightEyeOpenProbability: Float?,
    val isReadyForNextBlink: Boolean,
    val invalidationReason: String? = null
)
