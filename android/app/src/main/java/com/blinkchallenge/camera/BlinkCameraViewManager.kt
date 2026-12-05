package com.blinkchallenge.camera

import com.blinkchallenge.events.BlinkEventEmitter
import com.facebook.react.module.annotations.ReactModule
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.ViewManagerDelegate
import com.facebook.react.uimanager.annotations.ReactProp
import com.facebook.react.viewmanagers.BlinkCameraManagerDelegate
import com.facebook.react.viewmanagers.BlinkCameraManagerInterface

/**
 * Fabric-compatible React Native ViewManager for [BlinkCameraView].
 */
@ReactModule(name = BlinkCameraViewManager.REACT_CLASS)
class BlinkCameraViewManager :
    SimpleViewManager<BlinkCameraView>(),
    BlinkCameraManagerInterface<BlinkCameraView> {

    private val delegate: ViewManagerDelegate<BlinkCameraView> = BlinkCameraManagerDelegate(this)

    override fun getDelegate(): ViewManagerDelegate<BlinkCameraView> = delegate

    override fun getName(): String = REACT_CLASS

    override fun createViewInstance(reactContext: ThemedReactContext): BlinkCameraView {
        return BlinkCameraView(reactContext)
    }

    override fun onDropViewInstance(view: BlinkCameraView) {
        view.cleanup()
        super.onDropViewInstance(view)
    }

    @ReactProp(name = "cameraFacing")
    override fun setCameraFacing(view: BlinkCameraView, value: String?) {
        view.setCameraFacing(value)
    }

    @ReactProp(name = "isActive", defaultBoolean = false)
    override fun setIsActive(view: BlinkCameraView, value: Boolean) {
        view.setIsActive(value)
    }

    @ReactProp(name = "countingEnabled", defaultBoolean = true)
    override fun setCountingEnabled(view: BlinkCameraView, value: Boolean) {
        view.setCountingEnabled(value)
    }

    @ReactProp(name = "resetSignal", defaultInt = 0)
    override fun setResetSignal(view: BlinkCameraView, value: Int) {
        view.setResetSignal(value)
    }

    @ReactProp(name = "analysisMode")
    override fun setAnalysisMode(view: BlinkCameraView, value: String?) {
        view.setAnalysisMode(value)
    }

    @ReactProp(name = "eyeCalibrationSignal", defaultInt = 0)
    override fun setEyeCalibrationSignal(view: BlinkCameraView, value: Int) {
        view.setEyeCalibrationSignal(value)
    }

    @ReactProp(name = "captureSignal", defaultInt = 0)
    override fun setCaptureSignal(view: BlinkCameraView, value: Int) {
        view.setCaptureSignal(value)
    }

    @ReactProp(name = "gazeCalibrationSignal", defaultInt = 0)
    override fun setGazeCalibrationSignal(view: BlinkCameraView, value: Int) {
        view.setGazeCalibrationSignal(value)
    }

    @ReactProp(name = "gazeTrackingActive", defaultBoolean = false)
    override fun setGazeTrackingActive(view: BlinkCameraView, value: Boolean) {
        view.setGazeTrackingActive(value)
    }

    override fun getExportedCustomDirectEventTypeConstants(): MutableMap<String, Any> {
        return mutableMapOf(
            BlinkEventEmitter.EVENT_BLINK_DETECTED to mutableMapOf("registrationName" to "onBlinkDetected"),
            BlinkEventEmitter.EVENT_FACE_STATUS_CHANGE to mutableMapOf("registrationName" to "onFaceStatusChange"),
            BlinkEventEmitter.EVENT_CAMERA_ERROR to mutableMapOf("registrationName" to "onCameraError"),
            BlinkEventEmitter.EVENT_EYE_MEASUREMENT to mutableMapOf("registrationName" to "onEyeMeasurement"),
            BlinkEventEmitter.EVENT_EYE_SHAPE_CAPTURED to mutableMapOf("registrationName" to "onEyeShapeCaptured"),
            BlinkEventEmitter.EVENT_EYE_GAZE to mutableMapOf("registrationName" to "onEyeGaze")
        )
    }

    companion object {
        const val REACT_CLASS = "BlinkCamera"
    }
}
