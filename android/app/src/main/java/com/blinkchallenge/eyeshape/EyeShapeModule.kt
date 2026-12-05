package com.blinkchallenge.eyeshape

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import com.blinkchallenge.eyeopenness.EyePoint
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableMap
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.face.FaceContour
import com.google.mlkit.vision.face.FaceDetection
import com.google.mlkit.vision.face.FaceDetectorOptions
import java.io.File
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

/**
 * On-device Eye Shape analysis module operating on captured local images via ML Kit + [EyeShapeAnalyzer].
 * Never uploads photos and manages explicit user save/delete actions.
 */
class EyeShapeModule(
    reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {

    private val executor: ExecutorService = Executors.newSingleThreadExecutor()
    private val analyzer = EyeShapeAnalyzer()

    override fun getName(): String = NAME

    @ReactMethod
    fun analyzeCapturedImage(imageUri: String, promise: Promise) {
        executor.execute {
            val filePath = normalizeFilePath(imageUri)
            val file = File(filePath)
            if (!file.exists()) {
                promise.reject("FILE_NOT_FOUND", "Captured image file could not be found.")
                return@execute
            }

            val detector = FaceDetection.getClient(
                FaceDetectorOptions.Builder()
                    .setPerformanceMode(FaceDetectorOptions.PERFORMANCE_MODE_ACCURATE)
                    .setClassificationMode(FaceDetectorOptions.CLASSIFICATION_MODE_ALL)
                    .setContourMode(FaceDetectorOptions.CONTOUR_MODE_ALL)
                    .setMinFaceSize(0.15f)
                    .build()
            )

            try {
                val inputImage = InputImage.fromFilePath(reactApplicationContext, Uri.fromFile(file))
                val averageLuma = computeFileAverageLuma(file)

                detector.process(inputImage)
                    .addOnSuccessListener { faces ->
                        if (faces.isEmpty()) {
                            promise.resolve(
                                toWritableMap(
                                    EyeShapeAnalysisResult(
                                        isReliable = false,
                                        primaryShape = EyeShapeCategory.UNCERTAIN.displayName,
                                        secondaryCharacteristics = emptyList(),
                                        leftEyeResult = EyeShapeCategory.UNCERTAIN.displayName,
                                        rightEyeResult = EyeShapeCategory.UNCERTAIN.displayName,
                                        imageQuality = "poor",
                                        explanation = "No face detected in the captured image. Please center your face in even lighting.",
                                        limitationNote = EyeShapeAnalyzer.LIMITATION_NOTE,
                                        leftMetrics = null,
                                        rightMetrics = null
                                    )
                                )
                            )
                            return@addOnSuccessListener
                        }

                        if (faces.size > 1) {
                            promise.resolve(
                                toWritableMap(
                                    EyeShapeAnalysisResult(
                                        isReliable = false,
                                        primaryShape = EyeShapeCategory.UNCERTAIN.displayName,
                                        secondaryCharacteristics = emptyList(),
                                        leftEyeResult = EyeShapeCategory.UNCERTAIN.displayName,
                                        rightEyeResult = EyeShapeCategory.UNCERTAIN.displayName,
                                        imageQuality = "poor",
                                        explanation = "Multiple faces detected. Ensure only your face is visible.",
                                        limitationNote = EyeShapeAnalyzer.LIMITATION_NOTE,
                                        leftMetrics = null,
                                        rightMetrics = null
                                    )
                                )
                            )
                            return@addOnSuccessListener
                        }

                        val face = faces[0]
                        val leftPoints = face.getContour(FaceContour.LEFT_EYE)?.points
                            ?.map { EyePoint(it.x, it.y) }
                        val rightPoints = face.getContour(FaceContour.RIGHT_EYE)?.points
                            ?.map { EyePoint(it.x, it.y) }

                        val result = analyzer.analyze(
                            leftEyeContour = leftPoints,
                            rightEyeContour = rightPoints,
                            leftEyeOpenProbability = face.leftEyeOpenProbability,
                            rightEyeOpenProbability = face.rightEyeOpenProbability,
                            headEulerAngleX = face.headEulerAngleX,
                            headEulerAngleY = face.headEulerAngleY,
                            headEulerAngleZ = face.headEulerAngleZ,
                            averageLuma = averageLuma
                        )
                        promise.resolve(toWritableMap(result))
                    }
                    .addOnFailureListener { ex ->
                        promise.reject("ANALYSIS_FAILED", ex.localizedMessage ?: "Eye shape analysis failed.")
                    }
                    .addOnCompleteListener {
                        try {
                            detector.close()
                        } catch (_: Exception) {
                            // Ignore cleanup
                        }
                    }
            } catch (ex: Exception) {
                try {
                    detector.close()
                } catch (_: Exception) {
                    // Ignore cleanup
                }
                promise.reject("IMAGE_LOAD_FAILED", ex.localizedMessage ?: "Failed to read captured image.")
            }
        }
    }

    @ReactMethod
    fun saveCapturedImage(tempUri: String, promise: Promise) {
        executor.execute {
            try {
                val src = File(normalizeFilePath(tempUri))
                if (!src.exists()) {
                    promise.reject("FILE_NOT_FOUND", "Temporary image not found.")
                    return@execute
                }
                val dir = File(reactApplicationContext.filesDir, "saved_eye_shapes")
                if (!dir.exists()) {
                    dir.mkdirs()
                }
                val dst = File(dir, "eye_shape_${System.currentTimeMillis()}.jpg")
                src.copyTo(dst, overwrite = true)
                promise.resolve("file://${dst.absolutePath}")
            } catch (ex: Exception) {
                promise.reject("SAVE_FAILED", ex.localizedMessage ?: "Failed to save image.")
            }
        }
    }

    @ReactMethod
    fun deleteImage(imageUri: String, promise: Promise) {
        executor.execute {
            try {
                val file = File(normalizeFilePath(imageUri))
                val deleted = if (file.exists()) file.delete() else true
                promise.resolve(deleted)
            } catch (ex: Exception) {
                promise.reject("DELETE_FAILED", ex.localizedMessage ?: "Failed to delete image.")
            }
        }
    }

    override fun invalidate() {
        executor.shutdown()
        super.invalidate()
    }

    private fun normalizeFilePath(uriOrPath: String): String {
        return if (uriOrPath.startsWith("file://")) {
            Uri.parse(uriOrPath).path ?: uriOrPath.removePrefix("file://")
        } else {
            uriOrPath
        }
    }

    private fun computeFileAverageLuma(file: File): Float {
        var bitmap: Bitmap? = null
        return try {
            val opts = BitmapFactory.Options().apply { inSampleSize = 8 }
            bitmap = BitmapFactory.decodeFile(file.absolutePath, opts) ?: return 128f
            val w = bitmap.width
            val h = bitmap.height
            if (w <= 0 || h <= 0) return 128f
            var sum = 0.0
            var count = 0
            for (y in 0 until h step 4) {
                for (x in 0 until w step 4) {
                    val px = bitmap.getPixel(x, y)
                    val r = (px shr 16) and 0xFF
                    val g = (px shr 8) and 0xFF
                    val b = px and 0xFF
                    sum += 0.299 * r + 0.587 * g + 0.114 * b
                    count++
                }
            }
            if (count == 0) 128f else (sum / count).toFloat()
        } catch (_: Exception) {
            128f
        } finally {
            bitmap?.recycle()
        }
    }

    private fun toWritableMap(result: EyeShapeAnalysisResult): WritableMap {
        return Arguments.createMap().apply {
            putBoolean("isReliable", result.isReliable)
            putString("primaryShape", result.primaryShape)
            putArray(
                "secondaryCharacteristics",
                Arguments.createArray().apply {
                    result.secondaryCharacteristics.forEach { pushString(it) }
                }
            )
            putString("leftEyeResult", result.leftEyeResult)
            putString("rightEyeResult", result.rightEyeResult)
            putString("imageQuality", result.imageQuality)
            putString("explanation", result.explanation)
            putString("limitationNote", result.limitationNote)

            result.leftMetrics?.let { putMap("leftMetrics", metricsToMap(it)) }
            result.rightMetrics?.let { putMap("rightMetrics", metricsToMap(it)) }
        }
    }

    private fun metricsToMap(m: EyeGeometricMetrics): WritableMap {
        return Arguments.createMap().apply {
            putDouble("aspectRatio", m.aspectRatio.toDouble())
            putDouble("canthalTiltDegrees", m.canthalTiltDegrees.toDouble())
            putDouble("widthPx", m.widthPx.toDouble())
            putDouble("heightPx", m.heightPx.toDouble())
            putDouble("openProbability", (m.openProbability ?: -1f).toDouble())
        }
    }

    companion object {
        const val NAME = "EyeShapeModule"
    }
}
