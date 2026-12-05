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
import com.blinkchallenge.eyegaze.EyeGazeAnalyzer
import com.blinkchallenge.eyegaze.EyeGazeCalibration
import com.blinkchallenge.eyegaze.GazeCalibrationStage
import com.blinkchallenge.eyegaze.GazeDirection
import com.blinkchallenge.eyegaze.GazeQuality
import com.blinkchallenge.eyegaze.NormalizedIrisPosition
import com.blinkchallenge.eyeopenness.CalibrationStage
import com.blinkchallenge.eyeopenness.EyeOpennessAnalyzer
import com.blinkchallenge.eyeopenness.EyeOpennessCalibration
import com.blinkchallenge.eyeopenness.EyePoint
import com.blinkchallenge.eyeopenness.MeasurementQuality
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.face.Face
import com.google.mlkit.vision.face.FaceContour
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.math.abs

/**
 * CameraX [ImageAnalysis.Analyzer] that processes frames on a background executor via ML Kit
 * and routes results to [BlinkDetectionEngine], [EyeOpennessAnalyzer], or [EyeGazeAnalyzer].
 */
class CameraFrameAnalyzer(
    private val faceDetectionManager: FaceDetectionManager,
    private val blinkEngine: BlinkDetectionEngine,
    private val eventEmitter: BlinkEventEmitter,
    private val eyeOpennessAnalyzer: EyeOpennessAnalyzer = EyeOpennessAnalyzer(),
    private val eyeOpennessCalibration: EyeOpennessCalibration = EyeOpennessCalibration(),
    private val eyeGazeAnalyzer: EyeGazeAnalyzer = EyeGazeAnalyzer(),
    private val eyeGazeCalibration: EyeGazeCalibration = EyeGazeCalibration()
) : ImageAnalysis.Analyzer {

    private val isProcessing = AtomicBoolean(false)

    @Volatile
    var countingEnabled: Boolean = true

    @Volatile
    var analysisMode: String = MODE_BLINK

    @Volatile
    var isFrontCamera: Boolean = true

    @Volatile
    var gazeTrackingActive: Boolean = false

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

    @Volatile
    private var lastGazeDirection: GazeDirection? = null

    @Volatile
    private var lastGazeQuality: GazeQuality? = null

    @Volatile
    private var lastGazeEmitMs: Long = 0L

    fun resetStatusThrottle() {
        lastEmittedStatus = null
        lastEmittedMessage = null
        lastEmittedCalibrationReady = false
        lastStatusEmitMs = 0L
        lastEyeEmitMs = 0L
        lastEyeQuality = null
        lastGazeDirection = null
        lastGazeQuality = null
        lastGazeEmitMs = 0L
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

    fun startGazeCalibration() {
        eyeGazeAnalyzer.resetTrackingState()
        eyeGazeCalibration.start(SystemClock.elapsedRealtime())
        lastGazeEmitMs = 0L
        eventEmitter.emitEyeGaze(
            type = "gazeCalibrationStarted",
            calibrationStage = eyeGazeCalibration.getStage().name.lowercase(),
            calibrationProgress = 0f,
            message = "Center your face in good lighting."
        )
    }

    fun resetGaze() {
        eyeGazeAnalyzer.resetTrackingState()
        eyeGazeCalibration.reset()
        lastGazeDirection = null
        lastGazeQuality = null
        lastGazeEmitMs = 0L
    }

    fun setGazeTrackingEnabled(enabled: Boolean) {
        if (enabled == gazeTrackingActive) return
        gazeTrackingActive = enabled
        eyeGazeAnalyzer.resetTrackingState()
        lastGazeDirection = null
        lastGazeEmitMs = 0L
        eventEmitter.emitEyeGaze(
            type = if (enabled) "gazeTrackingStarted" else "gazeTrackingStopped",
            direction = GazeDirection.CENTER.name,
            quality = (lastGazeQuality ?: GazeQuality.FAIR).name,
            calibrationStage = eyeGazeCalibration.getStage().name.lowercase(),
            calibrationProgress = eyeGazeCalibration.getProgress(),
            message = if (enabled) "Eye gaze tracking started." else "Eye gaze tracking stopped."
        )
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
        val useEyeGaze = analysisMode == MODE_EYE_GAZE
        val useContours = useEyeOpenness || useEyeGaze

        val yPlaneSnapshot = if (useEyeGaze) captureYPlaneBytes(imageProxy) else null

        val inputImage = try {
            InputImage.fromMediaImage(mediaImage, rotationDegrees)
        } catch (ex: Exception) {
            isProcessing.set(false)
            imageProxy.close()
            if (useEyeGaze) {
                eventEmitter.emitEyeGaze(
                    type = "gazeTrackingError",
                    quality = GazeQuality.POOR.name,
                    message = "Unable to prepare camera frame."
                )
            } else if (useEyeOpenness) {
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
            useContours = useContours,
            onSuccess = { faces ->
                when {
                    useEyeGaze -> processEyeGazeFrame(
                        faces = faces,
                        imageWidth = imageWidth,
                        imageHeight = imageHeight,
                        rotationDegrees = rotationDegrees,
                        averageLuma = averageLuma,
                        yPlane = yPlaneSnapshot,
                        timestampMs = timestampMs
                    )
                    useEyeOpenness -> processEyeOpennessFrame(
                        faces = faces,
                        imageWidth = imageWidth,
                        imageHeight = imageHeight,
                        rotationDegrees = rotationDegrees,
                        averageLuma = averageLuma,
                        timestampMs = timestampMs
                    )
                    else -> processBlinkFrame(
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
                when {
                    useEyeGaze -> eventEmitter.emitEyeGaze(
                        type = "gazeTrackingError",
                        quality = GazeQuality.POOR.name,
                        message = "Face detection failed. Adjust lighting."
                    )
                    useEyeOpenness -> eventEmitter.emitEyeMeasurement(
                        type = "eyeMeasurementError",
                        quality = MeasurementQuality.POOR.label,
                        calibrationStage = eyeOpennessCalibration.getStage().name.lowercase(),
                        message = "Face analysis failed. Please adjust lighting."
                    )
                    else -> {
                        blinkEngine.onFaceLost(timestampMs)
                        emitStatusIfNeeded(
                            status = FaceQualityStatus.DETECTION_UNAVAILABLE.eventType,
                            message = FaceQualityStatus.DETECTION_UNAVAILABLE.detail,
                            nowMs = timestampMs
                        )
                    }
                }
            },
            onComplete = {
                isProcessing.set(false)
                imageProxy.close()
            }
        )
    }

    private fun processEyeGazeFrame(
        faces: List<Face>,
        imageWidth: Int,
        imageHeight: Int,
        rotationDegrees: Int,
        averageLuma: Float,
        yPlane: YPlaneSnapshot?,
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

        val quality = when {
            eval.status == FaceQualityStatus.FACE_DETECTED && averageLuma >= 55f -> GazeQuality.GOOD
            eval.status == FaceQualityStatus.FACE_DETECTED ||
                eval.status == FaceQualityStatus.FACE_NOT_CENTERED ||
                eval.status == FaceQualityStatus.FACE_TOO_FAR -> GazeQuality.FAIR
            else -> GazeQuality.POOR
        }

        if (quality != lastGazeQuality) {
            lastGazeQuality = quality
            eventEmitter.emitEyeGaze(
                type = "gazeTrackingQualityChanged",
                direction = (lastGazeDirection ?: GazeDirection.UNKNOWN).name,
                quality = quality.name,
                calibrationStage = eyeGazeCalibration.getStage().name.lowercase(),
                calibrationProgress = eyeGazeCalibration.getProgress(),
                message = eval.status.detail
            )
        }

        val primaryFace = eval.primaryFace
        if (primaryFace == null || eval.status == FaceQualityStatus.MULTIPLE_FACES || yPlane == null) {
            handleGazeLost(eval.status.detail, timestampMs)
            return
        }

        if (abs(primaryFace.headEulerAngleY) > 18f || abs(primaryFace.headEulerAngleX) > 18f) {
            handleGazeLost("Head turned too far. Face the camera directly.", timestampMs)
            return
        }

        val leftProb = primaryFace.leftEyeOpenProbability
        val rightProb = primaryFace.rightEyeOpenProbability
        val leftOpen = leftProb == null || leftProb >= 0.45f
        val rightOpen = rightProb == null || rightProb >= 0.45f

        val isRotated = rotationDegrees == 90 || rotationDegrees == 270
        val uprightW = if (isRotated) imageHeight else imageWidth
        val uprightH = if (isRotated) imageWidth else imageHeight

        val lumaReader: (Int, Int) -> Int = { ux, uy ->
            val rx: Int
            val ry: Int
            when (rotationDegrees) {
                90 -> {
                    rx = uy.coerceIn(0, yPlane.width - 1)
                    ry = (yPlane.height - 1 - ux).coerceIn(0, yPlane.height - 1)
                }
                180 -> {
                    rx = (yPlane.width - 1 - ux).coerceIn(0, yPlane.width - 1)
                    ry = (yPlane.height - 1 - uy).coerceIn(0, yPlane.height - 1)
                }
                270 -> {
                    rx = (yPlane.width - 1 - uy).coerceIn(0, yPlane.width - 1)
                    ry = ux.coerceIn(0, yPlane.height - 1)
                }
                else -> {
                    rx = ux.coerceIn(0, yPlane.width - 1)
                    ry = uy.coerceIn(0, yPlane.height - 1)
                }
            }
            val idx = ry * yPlane.rowStride + rx * yPlane.pixelStride
            if (idx in yPlane.bytes.indices) yPlane.bytes[idx].toInt() and 0xFF else 128
        }

        val rawLeftIris = if (leftOpen) {
            val pts = primaryFace.getContour(FaceContour.LEFT_EYE)?.points?.map { EyePoint(it.x, it.y) }
            eyeGazeAnalyzer.estimateIrisInEye(pts, uprightW, uprightH, lumaReader)
        } else null

        val rawRightIris = if (rightOpen) {
            val pts = primaryFace.getContour(FaceContour.RIGHT_EYE)?.points?.map { EyePoint(it.x, it.y) }
            eyeGazeAnalyzer.estimateIrisInEye(pts, uprightW, uprightH, lumaReader)
        } else null

        val leftIris = rawLeftIris?.let { mirrorIfFront(it) }
        val rightIris = rawRightIris?.let { mirrorIfFront(it) }

        val combinedIris = when {
            leftIris != null && rightIris != null -> NormalizedIrisPosition(
                (leftIris.x + rightIris.x) / 2f,
                (leftIris.y + rightIris.y) / 2f
            )
            leftIris != null -> leftIris
            else -> rightIris
        }

        val calStage = eyeGazeCalibration.getStage()
        if (calStage != GazeCalibrationStage.IDLE &&
            calStage != GazeCalibrationStage.COMPLETED &&
            calStage != GazeCalibrationStage.FAILED
        ) {
            val facePositioned = eval.status == FaceQualityStatus.FACE_DETECTED
            val finished = eyeGazeCalibration.onSample(
                iris = combinedIris,
                facePositioned = facePositioned,
                quality = quality,
                headYawDeg = primaryFace.headEulerAngleY,
                headPitchDeg = primaryFace.headEulerAngleX,
                nowMs = timestampMs
            )

            val newStage = eyeGazeCalibration.getStage()
            val newProgress = eyeGazeCalibration.getProgress()
            if (finished) {
                val profile = eyeGazeCalibration.getCalibratedProfile()
                if (newStage == GazeCalibrationStage.COMPLETED && profile != null) {
                    eyeGazeAnalyzer.setCalibratedProfile(profile)
                    eventEmitter.emitEyeGaze(
                        type = "gazeCalibrationCompleted",
                        direction = GazeDirection.CENTER.name,
                        quality = profile.quality.name,
                        leftEyeAvailable = leftIris != null,
                        rightEyeAvailable = rightIris != null,
                        normX = profile.centerX,
                        normY = profile.centerY,
                        calibrationStage = newStage.name.lowercase(),
                        calibrationProgress = 1f,
                        message = "Calibration complete."
                    )
                } else {
                    eventEmitter.emitEyeGaze(
                        type = "gazeTrackingError",
                        direction = GazeDirection.UNKNOWN.name,
                        quality = GazeQuality.POOR.name,
                        calibrationStage = GazeCalibrationStage.FAILED.name.lowercase(),
                        calibrationProgress = 0f,
                        message = eyeGazeCalibration.getFailureReason() ?: "Calibration failed. Please repeat."
                    )
                }
                return
            }

            if ((timestampMs - lastGazeEmitMs) >= GAZE_HEARTBEAT_MS) {
                lastGazeEmitMs = timestampMs
                eventEmitter.emitEyeGaze(
                    type = "gazeDirectionChanged",
                    direction = GazeDirection.CENTER.name,
                    quality = quality.name,
                    leftEyeAvailable = leftIris != null,
                    rightEyeAvailable = rightIris != null,
                    normX = combinedIris?.x ?: 0.5f,
                    normY = combinedIris?.y ?: 0.5f,
                    calibrationStage = newStage.name.lowercase(),
                    calibrationProgress = newProgress,
                    message = eval.status.detail
                )
            }
            return
        }

        val estimate = eyeGazeAnalyzer.process(
            leftIris = leftIris,
            rightIris = rightIris,
            quality = quality,
            timestampMs = timestampMs
        )

        val dirChanged = estimate.direction != lastGazeDirection
        val periodic = (timestampMs - lastGazeEmitMs) >= GAZE_HEARTBEAT_MS

        if (dirChanged || periodic) {
            lastGazeDirection = estimate.direction
            lastGazeEmitMs = timestampMs
            val eventType = if (estimate.direction == GazeDirection.UNKNOWN) {
                "gazeTrackingLost"
            } else {
                "gazeDirectionChanged"
            }
            eventEmitter.emitEyeGaze(
                type = eventType,
                direction = estimate.direction.name,
                quality = estimate.quality.name,
                leftEyeAvailable = estimate.leftEyeAvailable,
                rightEyeAvailable = estimate.rightEyeAvailable,
                normX = estimate.normX,
                normY = estimate.normY,
                calibrationStage = calStage.name.lowercase(),
                calibrationProgress = eyeGazeCalibration.getProgress(),
                message = eval.status.detail
            )
        }
    }

    private fun handleGazeLost(message: String, timestampMs: Long) {
        val calStage = eyeGazeCalibration.getStage()
        if (calStage != GazeCalibrationStage.IDLE &&
            calStage != GazeCalibrationStage.COMPLETED &&
            calStage != GazeCalibrationStage.FAILED
        ) {
            val timedOut = eyeGazeCalibration.onSample(null, false, GazeQuality.POOR, 0f, 0f, timestampMs)
            if (timedOut) {
                eventEmitter.emitEyeGaze(
                    type = "gazeTrackingError",
                    direction = GazeDirection.UNKNOWN.name,
                    quality = GazeQuality.POOR.name,
                    calibrationStage = GazeCalibrationStage.FAILED.name.lowercase(),
                    message = eyeGazeCalibration.getFailureReason() ?: "Calibration timed out."
                )
                return
            }
        }

        eyeGazeAnalyzer.process(null, null, GazeQuality.POOR, timestampMs)
        if (lastGazeDirection != GazeDirection.UNKNOWN || (timestampMs - lastGazeEmitMs) >= GAZE_HEARTBEAT_MS) {
            lastGazeDirection = GazeDirection.UNKNOWN
            lastGazeEmitMs = timestampMs
            eventEmitter.emitEyeGaze(
                type = "gazeTrackingLost",
                direction = GazeDirection.UNKNOWN.name,
                quality = GazeQuality.POOR.name,
                leftEyeAvailable = false,
                rightEyeAvailable = false,
                calibrationStage = calStage.name.lowercase(),
                calibrationProgress = eyeGazeCalibration.getProgress(),
                message = message
            )
        }
    }

    private fun mirrorIfFront(pos: NormalizedIrisPosition): NormalizedIrisPosition {
        return if (isFrontCamera) {
            NormalizedIrisPosition(x = 1f - pos.x, y = pos.y)
        } else {
            pos
        }
    }

    private fun captureYPlaneBytes(imageProxy: ImageProxy): YPlaneSnapshot? {
        return try {
            val plane = imageProxy.planes.firstOrNull() ?: return null
            val buffer = plane.buffer.duplicate()
            buffer.rewind()
            val bytes = ByteArray(buffer.remaining())
            buffer.get(bytes)
            YPlaneSnapshot(
                bytes = bytes,
                width = imageProxy.width,
                height = imageProxy.height,
                rowStride = plane.rowStride,
                pixelStride = plane.pixelStride
            )
        } catch (_: Exception) {
            null
        }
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

    private class YPlaneSnapshot(
        val bytes: ByteArray,
        val width: Int,
        val height: Int,
        val rowStride: Int,
        val pixelStride: Int
    )

    companion object {
        const val MODE_BLINK = "blink"
        const val MODE_EYE_OPENNESS = "eyeOpenness"
        const val MODE_EYE_SHAPE = "eyeShape"
        const val MODE_EYE_GAZE = "eyeGaze"
        private const val STATUS_HEARTBEAT_MS = 200L
        private const val EYE_HEARTBEAT_MS = 120L
        private const val GAZE_HEARTBEAT_MS = 120L
    }
}
