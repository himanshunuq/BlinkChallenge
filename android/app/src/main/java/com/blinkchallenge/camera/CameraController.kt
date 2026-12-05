package com.blinkchallenge.camera

import android.Manifest
import android.content.Context
import android.content.ContextWrapper
import android.content.pm.PackageManager
import android.util.Size
import android.view.Surface
import androidx.camera.core.Camera
import androidx.camera.core.CameraSelector
import androidx.camera.core.CameraState
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageCapture
import androidx.camera.core.ImageCaptureException
import androidx.camera.core.Preview
import androidx.camera.core.resolutionselector.ResolutionSelector
import androidx.camera.core.resolutionselector.ResolutionStrategy
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import androidx.lifecycle.LifecycleOwner
import androidx.lifecycle.Observer
import com.blinkchallenge.events.BlinkEventEmitter
import com.facebook.react.bridge.ReactContext
import java.io.File
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

/**
 * Manages CameraX [ProcessCameraProvider], [Preview], [ImageAnalysis], lifecycle binding,
 * camera switching, and camera interruption detection.
 */
class CameraController(
    private val context: Context,
    private val eventEmitter: BlinkEventEmitter
) {
    private val analysisExecutor: ExecutorService = Executors.newSingleThreadExecutor()
    private var cameraProvider: ProcessCameraProvider? = null
    private var boundCamera: Camera? = null
    private var imageCapture: ImageCapture? = null
    private var isShutDown = false

    private val cameraStateObserver = Observer<CameraState> { state ->
        val error = state.error ?: return@Observer
        val (code, message) = when (error.code) {
            CameraState.ERROR_CAMERA_IN_USE,
            CameraState.ERROR_MAX_CAMERAS_IN_USE ->
                "CAMERA_IN_USE" to "Camera is currently in use by another application."
            CameraState.ERROR_CAMERA_DISABLED ->
                "CAMERA_DISABLED" to "Camera is disabled by device policy."
            CameraState.ERROR_CAMERA_FATAL_ERROR ->
                "CAMERA_FATAL_ERROR" to "Camera hardware encountered a fatal error."
            else ->
                "CAMERA_INTERRUPTED" to "Camera stream was interrupted."
        }
        eventEmitter.emitCameraError(code, message)
    }

    fun bind(
        previewView: PreviewView,
        cameraFacing: String,
        analyzer: CameraFrameAnalyzer,
        enableCapture: Boolean = false
    ) {
        if (isShutDown) return

        if (ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            eventEmitter.emitCameraError(
                code = "PERMISSION_DENIED",
                message = "Camera permission is required to start the camera."
            )
            return
        }

        val lifecycleOwner = resolveLifecycleOwner()
        if (lifecycleOwner == null) {
            eventEmitter.emitCameraError(
                code = "LIFECYCLE_UNAVAILABLE",
                message = "Unable to resolve Android LifecycleOwner for camera."
            )
            return
        }

        val providerFuture = ProcessCameraProvider.getInstance(context)
        providerFuture.addListener({
            if (isShutDown) return@addListener

            try {
                val provider = providerFuture.get()
                cameraProvider = provider

                val lensFacing = if (cameraFacing.equals("back", ignoreCase = true)) {
                    CameraSelector.LENS_FACING_BACK
                } else {
                    CameraSelector.LENS_FACING_FRONT
                }

                val selector = CameraSelector.Builder()
                    .requireLensFacing(lensFacing)
                    .build()

                if (!provider.hasCamera(selector)) {
                    eventEmitter.emitCameraError(
                        code = "CAMERA_UNAVAILABLE",
                        message = "Selected $cameraFacing camera is unavailable on this device."
                    )
                    return@addListener
                }

                val targetRotation = previewView.display?.rotation ?: Surface.ROTATION_0
                val previewResolutionSelector = ResolutionSelector.Builder()
                    .setResolutionStrategy(
                        ResolutionStrategy(
                            Size(640, 480),
                            ResolutionStrategy.FALLBACK_RULE_CLOSEST_HIGHER_THEN_LOWER
                        )
                    )
                    .build()

                val analysisResolutionSelector = ResolutionSelector.Builder()
                    .setResolutionStrategy(
                        ResolutionStrategy(
                            Size(480, 360),
                            ResolutionStrategy.FALLBACK_RULE_CLOSEST_HIGHER_THEN_LOWER
                        )
                    )
                    .build()

                val preview = Preview.Builder()
                    .setResolutionSelector(previewResolutionSelector)
                    .setTargetRotation(targetRotation)
                    .build()
                    .also {
                        it.setSurfaceProvider(previewView.surfaceProvider)
                    }

                val imageAnalysis = ImageAnalysis.Builder()
                    .setResolutionSelector(analysisResolutionSelector)
                    .setTargetRotation(targetRotation)
                    .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                    .build()
                    .also {
                        it.setAnalyzer(analysisExecutor, analyzer)
                    }

                clearCameraStateObserver()
                provider.unbindAll()

                val captureUseCase = if (enableCapture) {
                    ImageCapture.Builder()
                        .setCaptureMode(ImageCapture.CAPTURE_MODE_MINIMIZE_LATENCY)
                        .setTargetRotation(targetRotation)
                        .build()
                } else {
                    null
                }
                imageCapture = captureUseCase

                val camera = if (captureUseCase != null) {
                    provider.bindToLifecycle(
                        lifecycleOwner,
                        selector,
                        preview,
                        imageAnalysis,
                        captureUseCase
                    )
                } else {
                    provider.bindToLifecycle(
                        lifecycleOwner,
                        selector,
                        preview,
                        imageAnalysis
                    )
                }
                boundCamera = camera
                camera.cameraInfo.cameraState.observe(lifecycleOwner, cameraStateObserver)

                eventEmitter.emitFaceStatus(
                    type = "cameraReady",
                    message = "Camera ready",
                    calibrationReady = false,
                    calibrationProgress = 0f
                )
            } catch (ex: Exception) {
                eventEmitter.emitCameraError(
                    code = "CAMERA_INIT_FAILED",
                    message = ex.localizedMessage ?: "Failed to initialize CameraX."
                )
            }
        }, ContextCompat.getMainExecutor(context))
    }

    fun capturePhoto(
        onCaptured: (String) -> Unit,
        onError: (String) -> Unit
    ) {
        val capture = imageCapture
        if (capture == null) {
            onError("Camera capture is not ready.")
            return
        }
        val outputFile = File(context.cacheDir, "eye_shape_capture_${System.currentTimeMillis()}.jpg")
        val outputOptions = ImageCapture.OutputFileOptions.Builder(outputFile).build()
        capture.takePicture(
            outputOptions,
            analysisExecutor,
            object : ImageCapture.OnImageSavedCallback {
                override fun onImageSaved(outputFileResults: ImageCapture.OutputFileResults) {
                    onCaptured("file://${outputFile.absolutePath}")
                }

                override fun onError(exception: ImageCaptureException) {
                    onError(exception.localizedMessage ?: "Failed to capture image.")
                }
            }
        )
    }

    fun unbind() {
        try {
            clearCameraStateObserver()
            cameraProvider?.unbindAll()
            boundCamera = null
            imageCapture = null
        } catch (_: Exception) {
            // Safe unbind
        }
    }

    fun shutdown() {
        isShutDown = true
        unbind()
        analysisExecutor.shutdown()
    }

    private fun clearCameraStateObserver() {
        try {
            boundCamera?.cameraInfo?.cameraState?.removeObserver(cameraStateObserver)
        } catch (_: Exception) {
            // Ignore cleanup failure
        }
    }

    private fun resolveLifecycleOwner(): LifecycleOwner? {
        if (context is ReactContext) {
            val activity = context.currentActivity
            if (activity is LifecycleOwner) {
                return activity
            }
        }
        var current: Context? = context
        while (current is ContextWrapper) {
            if (current is LifecycleOwner) {
                return current
            }
            current = current.baseContext
        }
        return null
    }
}
