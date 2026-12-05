package com.blinkchallenge.detection

import com.google.mlkit.vision.face.Face
import com.google.mlkit.vision.face.FaceDetection
import com.google.mlkit.vision.face.FaceDetector
import com.google.mlkit.vision.face.FaceDetectorOptions
import com.google.mlkit.vision.common.InputImage
import kotlin.math.abs

/**
 * Result of evaluating ML Kit face detection output against framing and quality thresholds.
 */
data class FaceEvaluationResult(
    val status: FaceQualityStatus,
    val primaryFace: Face?
)

/**
 * Manages the bundled Google ML Kit FaceDetector instance and evaluates face framing quality.
 */
class FaceDetectionManager(
    private val config: BlinkConfig = BlinkConfig()
) {
    private val detectorOptions: FaceDetectorOptions = FaceDetectorOptions.Builder()
        .setPerformanceMode(FaceDetectorOptions.PERFORMANCE_MODE_FAST)
        .setClassificationMode(FaceDetectorOptions.CLASSIFICATION_MODE_ALL)
        .setLandmarkMode(FaceDetectorOptions.LANDMARK_MODE_NONE)
        .enableTracking()
        .setMinFaceSize(0.15f)
        .build()

    private val contourDetectorOptions: FaceDetectorOptions by lazy {
        FaceDetectorOptions.Builder()
            .setPerformanceMode(FaceDetectorOptions.PERFORMANCE_MODE_FAST)
            .setClassificationMode(FaceDetectorOptions.CLASSIFICATION_MODE_ALL)
            .setContourMode(FaceDetectorOptions.CONTOUR_MODE_ALL)
            .enableTracking()
            .setMinFaceSize(0.15f)
            .build()
    }

    private val detector: FaceDetector = FaceDetection.getClient(detectorOptions)
    private val contourDetector: FaceDetector by lazy { FaceDetection.getClient(contourDetectorOptions) }

    fun process(
        image: InputImage,
        useContours: Boolean = false,
        onSuccess: (List<Face>) -> Unit,
        onFailure: (Exception) -> Unit,
        onComplete: () -> Unit
    ) {
        val activeDetector = if (useContours) contourDetector else detector
        activeDetector.process(image)
            .addOnSuccessListener(onSuccess)
            .addOnFailureListener(onFailure)
            .addOnCompleteListener { onComplete() }
    }

    fun evaluateFaces(
        faces: List<Face>,
        imageWidth: Int,
        imageHeight: Int,
        rotationDegrees: Int,
        averageLuma: Float
    ): FaceEvaluationResult {
        if (faces.isEmpty()) {
            val status = if (averageLuma < config.minimumLumaThreshold) {
                FaceQualityStatus.LOW_LIGHT
            } else {
                FaceQualityStatus.FACE_LOST
            }
            return FaceEvaluationResult(status = status, primaryFace = null)
        }

        if (faces.size > 1) {
            return FaceEvaluationResult(status = FaceQualityStatus.MULTIPLE_FACES, primaryFace = null)
        }

        val face = faces[0]
        val isRotated = rotationDegrees == 90 || rotationDegrees == 270
        val uprightWidth = (if (isRotated) imageHeight else imageWidth).coerceAtLeast(1).toFloat()
        val uprightHeight = (if (isRotated) imageWidth else imageHeight).coerceAtLeast(1).toFloat()

        val box = face.boundingBox
        val faceWidthRatio = box.width().toFloat() / uprightWidth
        if (faceWidthRatio < config.minimumFaceWidthRatio) {
            return FaceEvaluationResult(status = FaceQualityStatus.FACE_TOO_FAR, primaryFace = face)
        }

        val centerOffsetX = abs(box.centerX() - uprightWidth / 2f) / uprightWidth
        val centerOffsetY = abs(box.centerY() - uprightHeight / 2f) / uprightHeight
        if (centerOffsetX > config.centerToleranceRatio || centerOffsetY > config.centerToleranceRatio) {
            return FaceEvaluationResult(status = FaceQualityStatus.FACE_NOT_CENTERED, primaryFace = face)
        }

        if (averageLuma < config.minimumLumaThreshold &&
            (face.leftEyeOpenProbability == null || face.rightEyeOpenProbability == null)
        ) {
            return FaceEvaluationResult(status = FaceQualityStatus.LOW_LIGHT, primaryFace = face)
        }

        return FaceEvaluationResult(status = FaceQualityStatus.FACE_DETECTED, primaryFace = face)
    }

    fun close() {
        try {
            detector.close()
        } catch (_: Exception) {
            // Safe cleanup on shutdown
        }
        try {
            contourDetector.close()
        } catch (_: Exception) {
            // Safe cleanup on shutdown
        }
    }
}
