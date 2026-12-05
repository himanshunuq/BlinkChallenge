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
import com.google.mlkit.vision.common.InputImage
import java.util.concurrent.atomic.AtomicBoolean

/**
 * CameraX [ImageAnalysis.Analyzer] that processes frames on a background executor via ML Kit
 * and feeds eye-open probabilities to [BlinkDetectionEngine].
 *
 * Raw frames are never sent to React Native or persisted to storage.
 */
class CameraFrameAnalyzer(
    private val faceDetectionManager: FaceDetectionManager,
    private val blinkEngine: BlinkDetectionEngine,
    private val eventEmitter: BlinkEventEmitter
) : ImageAnalysis.Analyzer {

    private val isProcessing = AtomicBoolean(false)

    @Volatile
    var countingEnabled: Boolean = true

    @Volatile
    private var lastEmittedStatus: String? = null

    @Volatile
    private var lastEmittedMessage: String? = null

    @Volatile
    private var lastEmittedCalibrationReady: Boolean = false

    @Volatile
    private var lastStatusEmitMs: Long = 0L

    fun resetStatusThrottle() {
        lastEmittedStatus = null
        lastEmittedMessage = null
        lastEmittedCalibrationReady = false
        lastStatusEmitMs = 0L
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

        val inputImage = try {
            InputImage.fromMediaImage(mediaImage, rotationDegrees)
        } catch (ex: Exception) {
            isProcessing.set(false)
            imageProxy.close()
            emitStatusIfNeeded(
                status = FaceQualityStatus.DETECTION_UNAVAILABLE.eventType,
                message = "Unable to prepare camera frame",
                nowMs = timestampMs
            )
            return
        }

        faceDetectionManager.process(
            image = inputImage,
            onSuccess = { faces ->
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
                    return@process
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
                    return@process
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
            },
            onFailure = {
                blinkEngine.onFaceLost(timestampMs)
                emitStatusIfNeeded(
                    status = FaceQualityStatus.DETECTION_UNAVAILABLE.eventType,
                    message = FaceQualityStatus.DETECTION_UNAVAILABLE.detail,
                    nowMs = timestampMs
                )
            },
            onComplete = {
                isProcessing.set(false)
                imageProxy.close()
            }
        )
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
        private const val STATUS_HEARTBEAT_MS = 350L
    }
}
