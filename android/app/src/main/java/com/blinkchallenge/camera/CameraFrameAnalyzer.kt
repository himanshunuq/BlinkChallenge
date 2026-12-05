package com.blinkchallenge.camera

import android.os.SystemClock
import androidx.annotation.OptIn
import androidx.camera.core.ExperimentalGetImage
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageProxy
import com.blinkchallenge.detection.BlinkDetectionEngine
import com.blinkchallenge.detection.FaceDetectionManager
import com.blinkchallenge.detection.FaceQualityStatus
import com.blinkchallenge.events.BlinkEventEmitter
import com.blinkchallenge.eyeopenness.CalibrationStage
import com.blinkchallenge.eyeopenness.EyeOpennessAnalyzer
import com.blinkchallenge.eyeopenness.EyeOpennessCalibration
import com.blinkchallenge.eyeopenness.MeasurementQuality
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.face.Face
import com.google.mlkit.vision.face.FaceContour
import java.util.concurrent.atomic.AtomicBoolean

/**
 * CameraX [ImageAnalysis.Analyzer] that processes frames on a background executor via ML Kit
 * and routes results either to [BlinkDetectionEngine] or [EyeOpennessAnalyzer].
 *
 * Raw frames are never sent to React Native or persisted to storage.
 */
class CameraFrameAnalyzer(
    private val faceDetectionManager: FaceDetectionManager,
    private val blinkEngine: BlinkDetectionEngine,
    private val eventEmitter: BlinkEventEmitter,
    private val eyeOpennessAnalyzer: EyeOpennessAnalyzer = EyeOpennessAnalyzer(),
    private val eyeOpennessCalibration: EyeOpennessCalibration = EyeOpennessCalibration()
) : ImageAnalysis.Analyzer {

    private val isProcessing = AtomicBoolean(false)

    @Volatile
    var countingEnabled: Boolean = true

    @Volatile
    var analysisMode: String = MODE_BLINK

    @Volatile
    private var lastEmittedStatus: String? = null

    @Volatile
    private var lastEmittedMessage: String? = null

    @Volatile
    private var lastEmittedCalibrationReady: Boolean = false

    @Volatile
    private var lastStatusEmitMs: Long = 0L

    @Volatile
    private var lastEyeEmitMs: Long = 0L

    @Volatile
    private var lastEyeQuality: String? = null

    fun resetStatusThrottle() {
        lastEmittedStatus = null
        lastEmittedMessage = null
        lastEmittedCalibrationReady = false
        lastStatusEmitMs = 0L
        lastEyeEmitMs = 0L
        lastEyeQuality = null
    }

    fun startEyeCalibration() {
        eyeOpennessAnalyzer.reset()
        eyeOpennessCalibration.start(SystemClock.elapsedRealtime())
        lastEyeEmitMs = 0L
        eventEmitter.emitEyeMeasurement(
            type = "eyeCalibrationStarted",
            calibrationStage = eyeOpennessCalibration.getStage().name.lowercase(),
            calibrationProgress = 0f,
            message = "Position your face in the center and look at the camera."
        )
    }

    fun resetEyeOpenness() {
        eyeOpennessAnalyzer.reset()
        eyeOpennessCalibration.reset()
        lastEyeEmitMs = 0L
        lastEyeQuality = null
    }

    @OptIn(ExperimentalGetImage::class)
    override fun analyze(imageProxy: ImageProxy) {
        val mediaImage = imageProxy.image
        if (mediaImage == null || !isProcessing.compareAndSet(false, true)) {
            imageProxy.close()
            return
        }

        val timestampMs = SystemClock.elapsedRealtime()
        val rotationDegrees = imageProxy.imageInfo.rotationDegrees
        val imageWidth = imageProxy.width
        val imageHeight = imageProxy.height
        val averageLuma = computeAverageLuma(imageProxy)
        val useEyeOpenness = analysisMode == MODE_EYE_OPENNESS

        val inputImage = try {
            InputImage.fromMediaImage(mediaImage, rotationDegrees)
        } catch (ex: Exception) {
            isProcessing.set(false)
            imageProxy.close()
            if (useEyeOpenness) {
                eventEmitter.emitEyeMeasurement(
                    type = "eyeMeasurementError",
                    quality = MeasurementQuality.POOR.label,
                    calibrationStage = eyeOpennessCalibration.getStage().name.lowercase(),
                    message = "Unable to prepare camera frame."
                )
            } else {
                emitStatusIfNeeded(
                    status = FaceQualityStatus.DETECTION_UNAVAILABLE.eventType,
                    message = "Unable to prepare camera frame",
                    nowMs = timestampMs
                )
            }
            return
        }

        faceDetectionManager.process(
            image = inputImage,
            useContours = useEyeOpenness,
            onSuccess = { faces ->
                if (useEyeOpenness) {
                    processEyeOpennessFrame(
                        faces = faces,
                        imageWidth = imageWidth,
                        imageHeight = imageHeight,
                        rotationDegrees = rotationDegrees,
                        averageLuma = averageLuma,
                        timestampMs = timestampMs
                    )
                } else {
                    processBlinkFrame(
                        faces = faces,
                        imageWidth = imageWidth,
                        imageHeight = imageHeight,
                        rotationDegrees = rotationDegrees,
                        averageLuma = averageLuma,
                        timestampMs = timestampMs
                    )
                }
            },
            onFailure = {
                if (useEyeOpenness) {
                    eventEmitter.emitEyeMeasurement(
                        type = "eyeMeasurementError",
                        quality = MeasurementQuality.POOR.label,
                        calibrationStage = eyeOpennessCalibration.getStage().name.lowercase(),
                        message = "Face analysis failed. Please adjust lighting."
                    )
                } else {
                    blinkEngine.onFaceLost(timestampMs)
                    emitStatusIfNeeded(
                        status = FaceQualityStatus.DETECTION_UNAVAILABLE.eventType,
                        message = FaceQualityStatus.DETECTION_UNAVAILABLE.detail,
                        nowMs = timestampMs
                    )
                }
            },
            onComplete = {
                isProcessing.set(false)
                imageProxy.close()
            }
        )
    }

    private fun processBlinkFrame(
        faces: List<Face>,
        imageWidth: Int,
        imageHeight: Int,
        rotationDegrees: Int,
        averageLuma: Float,
        timestampMs: Long
    ) {
        val eval = faceDetectionManager.evaluateFaces(
            faces = faces,
            imageWidth = imageWidth,
            imageHeight = imageHeight,
            rotationDegrees = rotationDegrees,
            averageLuma = averageLuma
        )

        val primaryFace = eval.primaryFace
        if (primaryFace == null || eval.status == FaceQualityStatus.MULTIPLE_FACES) {
            blinkEngine.onFaceLost(timestampMs)
            emitStatusIfNeeded(
                status = eval.status.eventType,
                message = eval.status.detail,
                nowMs = timestampMs
            )
            return
        }

        val leftProb = primaryFace.leftEyeOpenProbability
        val rightProb = primaryFace.rightEyeOpenProbability

        if (leftProb == null || rightProb == null) {
            blinkEngine.onFaceLost(timestampMs)
            val status = if (eval.status == FaceQualityStatus.LOW_LIGHT) {
                FaceQualityStatus.LOW_LIGHT
            } else {
                FaceQualityStatus.DETECTION_UNAVAILABLE
            }
            emitStatusIfNeeded(
                status = status.eventType,
                message = status.detail,
                nowMs = timestampMs
            )
            return
        }

        val isCounting = countingEnabled
        val result = blinkEngine.processFrame(
            leftEyeOpenProbability = leftProb,
            rightEyeOpenProbability = rightProb,
            timestampMs = timestampMs,
            trackingId = primaryFace.trackingId,
            countingEnabled = isCounting
        )

        if (result.blinkDetected && isCounting) {
            eventEmitter.emitBlinkDetected(
                count = result.totalBlinks,
                timestampMs = System.currentTimeMillis()
            )
        }

        val calibrationReady = blinkEngine.isCalibrationStable()
        val calibrationProgress = blinkEngine.getCalibrationProgress()

        emitStatusIfNeeded(
            status = eval.status.eventType,
            message = eval.status.detail,
            nowMs = timestampMs,
            calibrationReady = calibrationReady,
            calibrationProgress = calibrationProgress,
            leftProb = leftProb,
            rightProb = rightProb
        )
    }

    private fun processEyeOpennessFrame(
        faces: List<Face>,
        imageWidth: Int,
        imageHeight: Int,
        rotationDegrees: Int,
        averageLuma: Float,
        timestampMs: Long
    ) {
        val eval = faceDetectionManager.evaluateFaces(
            faces = faces,
            imageWidth = imageWidth,
            imageHeight = imageHeight,
            rotationDegrees = rotationDegrees,
            averageLuma = averageLuma
        )

        emitStatusIfNeeded(
            status = eval.status.eventType,
            message = eval.status.detail,
            nowMs = timestampMs
        )

        val quality = when (eval.status) {
            FaceQualityStatus.FACE_DETECTED -> MeasurementQuality.GOOD
            FaceQualityStatus.FACE_NOT_CENTERED,
            FaceQualityStatus.FACE_TOO_FAR -> MeasurementQuality.FAIR
            else -> MeasurementQuality.POOR
        }

        if (quality.label != lastEyeQuality) {
            lastEyeQuality = quality.label
            eventEmitter.emitEyeMeasurement(
                type = "eyeMeasurementQualityChanged",
                quality = quality.label,
                calibrationStage = eyeOpennessCalibration.getStage().name.lowercase(),
                calibrationProgress = eyeOpennessCalibration.getStageProgress(),
                message = eval.status.detail
            )
        }

        val primaryFace = eval.primaryFace
        if (primaryFace == null || eval.status == FaceQualityStatus.MULTIPLE_FACES) {
            eyeOpennessCalibration.onMeasurement(null, facePositioned = false, nowMs = timestampMs)
            if ((timestampMs - lastEyeEmitMs) >= EYE_HEARTBEAT_MS) {
                lastEyeEmitMs = timestampMs
                eventEmitter.emitEyeMeasurement(
                    type = "eyeMeasurementUnavailable",
                    quality = MeasurementQuality.POOR.label,
                    calibrationStage = eyeOpennessCalibration.getStage().name.lowercase(),
                    calibrationProgress = eyeOpennessCalibration.getStageProgress(),
                    message = eval.status.detail
                )
            }
            return
        }

        val leftContour = primaryFace.getContour(FaceContour.LEFT_EYE)?.points
        val rightContour = primaryFace.getContour(FaceContour.RIGHT_EYE)?.points
        val leftEar = eyeOpennessAnalyzer.computeEarFromContour(leftContour)
        val rightEar = eyeOpennessAnalyzer.computeEarFromContour(rightContour)
        val leftProb = primaryFace.leftEyeOpenProbability
        val rightProb = primaryFace.rightEyeOpenProbability

        val measurement = eyeOpennessAnalyzer.process(
            leftProbability = leftProb,
            rightProbability = rightProb,
            leftEar = leftEar,
            rightEar = rightEar,
            quality = quality,
            timestampMs = timestampMs
        )

        if (measurement == null) {
            eyeOpennessCalibration.onMeasurement(null, facePositioned = false, nowMs = timestampMs)
            if ((timestampMs - lastEyeEmitMs) >= EYE_HEARTBEAT_MS) {
                lastEyeEmitMs = timestampMs
                eventEmitter.emitEyeMeasurement(
                    type = "eyeMeasurementUnavailable",
                    quality = MeasurementQuality.POOR.label,
                    calibrationStage = eyeOpennessCalibration.getStage().name.lowercase(),
                    calibrationProgress = eyeOpennessCalibration.getStageProgress(),
                    message = "Eye landmarks/probabilities unavailable. Improve lighting."
                )
            }
            return
        }

        val facePositioned = eval.status == FaceQualityStatus.FACE_DETECTED
        val calibrationFinished = eyeOpennessCalibration.onMeasurement(
            measurement = measurement,
            facePositioned = facePositioned,
            nowMs = timestampMs
        )

        val stage = eyeOpennessCalibration.getStage()
        val progress = eyeOpennessCalibration.getStageProgress()

        if (calibrationFinished) {
            val summary = eyeOpennessCalibration.getSummary()
            if (stage == CalibrationStage.COMPLETED && summary != null) {
                eventEmitter.emitEyeMeasurement(
                    type = "eyeCalibrationCompleted",
                    leftOpenness = measurement.leftOpennessIndex,
                    rightOpenness = measurement.rightOpennessIndex,
                    symmetryDifference = summary.symmetryDifference,
                    leftProbability = measurement.leftProbability,
                    rightProbability = measurement.rightProbability,
                    leftEar = measurement.leftEar,
                    rightEar = measurement.rightEar,
                    isStable = true,
                    quality = summary.quality.label,
                    calibrationStage = CalibrationStage.COMPLETED.name.lowercase(),
                    calibrationProgress = 1f,
                    naturalBaseline = summary.naturalBaseline,
                    comfortableMax = summary.comfortableMax,
                    maxLeft = summary.maxLeft,
                    maxRight = summary.maxRight,
                    message = "Calibration completed."
                )
                return
            } else if (stage == CalibrationStage.FAILED) {
                eventEmitter.emitEyeMeasurement(
                    type = "eyeMeasurementError",
                    quality = MeasurementQuality.POOR.label,
                    calibrationStage = CalibrationStage.FAILED.name.lowercase(),
                    calibrationProgress = 0f,
                    message = "Calibration timed out due to unstable tracking. Please repeat."
                )
                return
            }
        }

        if ((timestampMs - lastEyeEmitMs) >= EYE_HEARTBEAT_MS) {
            lastEyeEmitMs = timestampMs
            eventEmitter.emitEyeMeasurement(
                type = "eyeMeasurementUpdated",
                leftOpenness = measurement.leftOpennessIndex,
                rightOpenness = measurement.rightOpennessIndex,
                symmetryDifference = measurement.symmetryDifference,
                leftProbability = measurement.leftProbability,
                rightProbability = measurement.rightProbability,
                leftEar = measurement.leftEar,
                rightEar = measurement.rightEar,
                isStable = measurement.isStable,
                quality = measurement.quality.label,
                calibrationStage = stage.name.lowercase(),
                calibrationProgress = progress,
                message = eval.status.detail
            )
        }
    }

    private fun emitStatusIfNeeded(
        status: String,
        message: String,
        nowMs: Long,
        calibrationReady: Boolean = false,
        calibrationProgress: Float = 0f,
        leftProb: Float? = null,
        rightProb: Float? = null
    ) {
        val changed =
            status != lastEmittedStatus ||
                message != lastEmittedMessage ||
                calibrationReady != lastEmittedCalibrationReady
        val periodicRefresh = (nowMs - lastStatusEmitMs) >= STATUS_HEARTBEAT_MS

        if (changed || periodicRefresh) {
            lastEmittedStatus = status
            lastEmittedMessage = message
            lastEmittedCalibrationReady = calibrationReady
            lastStatusEmitMs = nowMs
            eventEmitter.emitFaceStatus(
                type = status,
                message = message,
                calibrationReady = calibrationReady,
                calibrationProgress = calibrationProgress,
                leftEyeOpenProbability = leftProb,
                rightEyeOpenProbability = rightProb
            )
        }
    }

    private fun computeAverageLuma(imageProxy: ImageProxy): Float {
        return try {
            val plane = imageProxy.planes.firstOrNull() ?: return 128f
            val buffer = plane.buffer.duplicate()
            buffer.rewind()
            val remaining = buffer.remaining()
            if (remaining <= 0) return 128f

            var sum = 0L
            var count = 0
            val step = 16
            var idx = 0
            while (idx < remaining) {
                sum += (buffer.get(idx).toInt() and 0xFF)
                count++
                idx += step
            }
            if (count == 0) 128f else sum.toFloat() / count.toFloat()
        } catch (_: Exception) {
            128f
        }
    }

    companion object {
        const val MODE_BLINK = "blink"
        const val MODE_EYE_OPENNESS = "eyeOpenness"
        const val MODE_EYE_SHAPE = "eyeShape"
        private const val STATUS_HEARTBEAT_MS = 200L
        private const val EYE_HEARTBEAT_MS = 120L
    }
}
