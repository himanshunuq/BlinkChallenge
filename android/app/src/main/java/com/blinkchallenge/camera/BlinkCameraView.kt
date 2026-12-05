package com.blinkchallenge.camera

import android.os.SystemClock
import android.view.ViewGroup
import android.widget.FrameLayout
import androidx.camera.view.PreviewView
import com.blinkchallenge.detection.BlinkConfig
import com.blinkchallenge.detection.BlinkDetectionEngine
import com.blinkchallenge.detection.FaceDetectionManager
import com.blinkchallenge.events.BlinkEventEmitter
import com.facebook.react.bridge.LifecycleEventListener
import com.facebook.react.uimanager.ThemedReactContext

/**
 * Native React view wrapping CameraX [PreviewView] and background ML Kit blink detection.
 */
class BlinkCameraView(
    private val themedContext: ThemedReactContext
) : FrameLayout(themedContext), LifecycleEventListener {

    private val previewView: PreviewView = PreviewView(themedContext).apply {
        layoutParams = LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT
        )
        implementationMode = PreviewView.ImplementationMode.COMPATIBLE
        scaleType = PreviewView.ScaleType.FILL_CENTER
    }

    private val blinkConfig = BlinkConfig()
    private val blinkEngine = BlinkDetectionEngine(blinkConfig)
    private val faceDetectionManager = FaceDetectionManager(blinkConfig)
    private val eventEmitter = BlinkEventEmitter(this)
    private val analyzer = CameraFrameAnalyzer(faceDetectionManager, blinkEngine, eventEmitter)
    private val cameraController = CameraController(themedContext, eventEmitter)

    private var cameraFacing: String = "front"
    private var isActive: Boolean = false
    private var lastResetSignal: Int = 0
    private var lastEyeCalibrationSignal: Int = 0
    private var lastCaptureSignal: Int = 0
    private var lastGazeCalibrationSignal: Int = 0
    private var isBound: Boolean = false
    private var isCleanedUp: Boolean = false

    private val layoutRunnable = Runnable {
        measure(
            MeasureSpec.makeMeasureSpec(width, MeasureSpec.EXACTLY),
            MeasureSpec.makeMeasureSpec(height, MeasureSpec.EXACTLY)
        )
        layout(left, top, right, bottom)
    }

    init {
        addView(previewView)
        themedContext.addLifecycleEventListener(this)
    }

    override fun requestLayout() {
        super.requestLayout()
        post(layoutRunnable)
    }

    fun setCameraFacing(facing: String?) {
        val normalized = if (facing.equals("back", ignoreCase = true)) "back" else "front"
        if (normalized == cameraFacing) return
        cameraFacing = normalized
        analyzer.isFrontCamera = normalized == "front"
        blinkEngine.onFaceLost(SystemClock.elapsedRealtime())
        analyzer.resetStatusThrottle()
        if (isActive && isAttachedToWindow) {
            rebindCamera()
        }
    }

    fun setIsActive(active: Boolean) {
        if (active == isActive) return
        isActive = active
        if (active && isAttachedToWindow) {
            rebindCamera()
        } else {
            unbindCamera()
        }
    }

    fun setCountingEnabled(enabled: Boolean) {
        analyzer.countingEnabled = enabled
    }

    fun setResetSignal(signal: Int) {
        if (signal == lastResetSignal) return
        lastResetSignal = signal
        blinkEngine.reset(resetCount = true)
        analyzer.resetStatusThrottle()
    }

    fun setAnalysisMode(mode: String?) {
        val normalized = when (mode) {
            CameraFrameAnalyzer.MODE_EYE_OPENNESS -> CameraFrameAnalyzer.MODE_EYE_OPENNESS
            CameraFrameAnalyzer.MODE_EYE_SHAPE -> CameraFrameAnalyzer.MODE_EYE_SHAPE
            CameraFrameAnalyzer.MODE_EYE_GAZE -> CameraFrameAnalyzer.MODE_EYE_GAZE
            else -> CameraFrameAnalyzer.MODE_BLINK
        }
        if (normalized == analyzer.analysisMode) return
        val captureChanged =
            (normalized == CameraFrameAnalyzer.MODE_EYE_SHAPE) !=
                (analyzer.analysisMode == CameraFrameAnalyzer.MODE_EYE_SHAPE)
        analyzer.analysisMode = normalized
        analyzer.resetStatusThrottle()
        when (normalized) {
            CameraFrameAnalyzer.MODE_EYE_OPENNESS -> analyzer.resetEyeOpenness()
            CameraFrameAnalyzer.MODE_EYE_GAZE -> analyzer.resetGaze()
            else -> blinkEngine.reset(resetCount = true)
        }
        if (captureChanged && isActive && isAttachedToWindow) {
            rebindCamera()
        }
    }

    fun setEyeCalibrationSignal(signal: Int) {
        if (signal == lastEyeCalibrationSignal) return
        lastEyeCalibrationSignal = signal
        if (signal > 0) {
            analyzer.startEyeCalibration()
        } else {
            analyzer.resetEyeOpenness()
        }
    }

    fun setCaptureSignal(signal: Int) {
        if (signal == lastCaptureSignal) return
        lastCaptureSignal = signal
        if (signal > 0 && isActive && isAttachedToWindow) {
            cameraController.capturePhoto(
                onCaptured = { uri -> eventEmitter.emitEyeShapeCaptured(uri) },
                onError = { msg -> eventEmitter.emitCameraError("CAPTURE_FAILED", msg) }
            )
        }
    }

    fun setGazeCalibrationSignal(signal: Int) {
        if (signal == lastGazeCalibrationSignal) return
        lastGazeCalibrationSignal = signal
        if (signal > 0) {
            analyzer.startGazeCalibration()
        } else {
            analyzer.resetGaze()
        }
    }

    fun setGazeTrackingActive(active: Boolean) {
        analyzer.setGazeTrackingEnabled(active)
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        if (isActive && !isBound) {
            rebindCamera()
        }
    }

    override fun onDetachedFromWindow() {
        unbindCamera()
        super.onDetachedFromWindow()
    }

    override fun onHostResume() {
        if (isActive && isAttachedToWindow && !isCleanedUp) {
            rebindCamera()
        }
    }

    override fun onHostPause() {
        blinkEngine.onFaceLost(SystemClock.elapsedRealtime())
        unbindCamera()
    }

    override fun onHostDestroy() {
        cleanup()
    }

    fun cleanup() {
        if (isCleanedUp) return
        isCleanedUp = true
        removeCallbacks(layoutRunnable)
        themedContext.removeLifecycleEventListener(this)
        cameraController.shutdown()
        faceDetectionManager.close()
        isBound = false
    }

    private fun rebindCamera() {
        if (isCleanedUp || !isActive) return
        isBound = true
        val enableCapture = analyzer.analysisMode == CameraFrameAnalyzer.MODE_EYE_SHAPE
        cameraController.bind(previewView, cameraFacing, analyzer, enableCapture)
        post(layoutRunnable)
    }

    private fun unbindCamera() {
        if (!isBound) return
        isBound = false
        blinkEngine.onFaceLost(SystemClock.elapsedRealtime())
        cameraController.unbind()
    }
}
