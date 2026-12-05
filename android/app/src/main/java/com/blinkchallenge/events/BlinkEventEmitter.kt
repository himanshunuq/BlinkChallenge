package com.blinkchallenge.events

import android.view.View
import com.blinkchallenge.eyegaze.EyeGazeNativeEvent
import com.blinkchallenge.eyeopenness.EyeMeasurementNativeEvent
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactContext
import com.facebook.react.bridge.WritableMap
import com.facebook.react.uimanager.UIManagerHelper
import com.facebook.react.uimanager.common.UIManagerType
import com.facebook.react.uimanager.events.Event

private class BlinkDetectedNativeEvent(
    surfaceId: Int,
    viewTag: Int,
    private val count: Int,
    private val timestamp: Double
) : Event<BlinkDetectedNativeEvent>(surfaceId, viewTag) {
    override fun getEventName(): String = EVENT_NAME

    override fun getEventData(): WritableMap = Arguments.createMap().apply {
        putString("type", "blinkDetected")
        putInt("count", count)
        putDouble("timestamp", timestamp)
    }

    companion object {
        const val EVENT_NAME = "topBlinkDetected"
    }
}

private class FaceStatusChangeNativeEvent(
    surfaceId: Int,
    viewTag: Int,
    private val type: String,
    private val message: String,
    private val calibrationReady: Boolean,
    private val calibrationProgress: Double,
    private val leftEyeOpenProbability: Double,
    private val rightEyeOpenProbability: Double
) : Event<FaceStatusChangeNativeEvent>(surfaceId, viewTag) {
    override fun getEventName(): String = EVENT_NAME

    override fun getEventData(): WritableMap = Arguments.createMap().apply {
        putString("type", type)
        putString("message", message)
        putBoolean("calibrationReady", calibrationReady)
        putDouble("calibrationProgress", calibrationProgress)
        putDouble("leftEyeOpenProbability", leftEyeOpenProbability)
        putDouble("rightEyeOpenProbability", rightEyeOpenProbability)
    }

    companion object {
        const val EVENT_NAME = "topFaceStatusChange"
    }
}

private class CameraErrorNativeEvent(
    surfaceId: Int,
    viewTag: Int,
    private val code: String,
    private val message: String
) : Event<CameraErrorNativeEvent>(surfaceId, viewTag) {
    override fun getEventName(): String = EVENT_NAME

    override fun getEventData(): WritableMap = Arguments.createMap().apply {
        putString("type", "cameraError")
        putString("code", code)
        putString("message", message)
    }

    companion object {
        const val EVENT_NAME = "topCameraError"
    }
}

private class EyeShapeCapturedNativeEvent(
    surfaceId: Int,
    viewTag: Int,
    private val uri: String,
    private val timestamp: Double
) : Event<EyeShapeCapturedNativeEvent>(surfaceId, viewTag) {
    override fun getEventName(): String = EVENT_NAME

    override fun getEventData(): WritableMap = Arguments.createMap().apply {
        putString("type", "eyeShapeCaptured")
        putString("uri", uri)
        putDouble("timestamp", timestamp)
    }

    companion object {
        const val EVENT_NAME = "topEyeShapeCaptured"
    }
}

/**
 * Dispatches structured native camera and blink events to the Fabric UI EventDispatcher.
 */
class BlinkEventEmitter(private val view: View) {

    fun emitBlinkDetected(count: Int, timestampMs: Long) {
        dispatch { surfaceId, reactTag ->
            BlinkDetectedNativeEvent(surfaceId, reactTag, count, timestampMs.toDouble())
        }
    }

    fun emitFaceStatus(
        type: String,
        message: String,
        calibrationReady: Boolean = false,
        calibrationProgress: Float = 0f,
        leftEyeOpenProbability: Float? = null,
        rightEyeOpenProbability: Float? = null
    ) {
        dispatch { surfaceId, reactTag ->
            FaceStatusChangeNativeEvent(
                surfaceId = surfaceId,
                viewTag = reactTag,
                type = type,
                message = message,
                calibrationReady = calibrationReady,
                calibrationProgress = calibrationProgress.toDouble(),
                leftEyeOpenProbability = (leftEyeOpenProbability ?: -1f).toDouble(),
                rightEyeOpenProbability = (rightEyeOpenProbability ?: -1f).toDouble()
            )
        }
    }

    fun emitCameraError(code: String, message: String) {
        dispatch { surfaceId, reactTag ->
            CameraErrorNativeEvent(surfaceId, reactTag, code, message)
        }
    }

    fun emitEyeShapeCaptured(uri: String, timestampMs: Long = System.currentTimeMillis()) {
        dispatch { surfaceId, reactTag ->
            EyeShapeCapturedNativeEvent(surfaceId, reactTag, uri, timestampMs.toDouble())
        }
    }

    fun emitEyeGaze(
        type: String,
        direction: String = "UNKNOWN",
        quality: String = "FAIR",
        leftEyeAvailable: Boolean = false,
        rightEyeAvailable: Boolean = false,
        normX: Float = 0.5f,
        normY: Float = 0.5f,
        calibrationStage: String = "idle",
        calibrationProgress: Float = 0f,
        message: String = "",
        timestampMs: Long = System.currentTimeMillis()
    ) {
        dispatch { surfaceId, reactTag ->
            EyeGazeNativeEvent(
                surfaceId = surfaceId,
                viewTag = reactTag,
                type = type,
                direction = direction,
                quality = quality,
                leftEyeAvailable = leftEyeAvailable,
                rightEyeAvailable = rightEyeAvailable,
                normX = normX.toDouble(),
                normY = normY.toDouble(),
                calibrationStage = calibrationStage,
                calibrationProgress = calibrationProgress.toDouble(),
                message = message,
                timestamp = timestampMs.toDouble()
            )
        }
    }

    fun emitEyeMeasurement(
        type: String,
        leftOpenness: Float = -1f,
        rightOpenness: Float = -1f,
        symmetryDifference: Float = 0f,
        leftProbability: Float? = null,
        rightProbability: Float? = null,
        leftEar: Float? = null,
        rightEar: Float? = null,
        isStable: Boolean = false,
        quality: String = "fair",
        calibrationStage: String = "idle",
        calibrationProgress: Float = 0f,
        naturalBaseline: Float = -1f,
        comfortableMax: Float = -1f,
        maxLeft: Float = -1f,
        maxRight: Float = -1f,
        message: String = "",
        timestampMs: Long = System.currentTimeMillis()
    ) {
        dispatch { surfaceId, reactTag ->
            EyeMeasurementNativeEvent(
                surfaceId = surfaceId,
                viewTag = reactTag,
                type = type,
                leftOpenness = leftOpenness.toDouble(),
                rightOpenness = rightOpenness.toDouble(),
                symmetryDifference = symmetryDifference.toDouble(),
                leftProbability = (leftProbability ?: -1f).toDouble(),
                rightProbability = (rightProbability ?: -1f).toDouble(),
                leftEar = (leftEar ?: -1f).toDouble(),
                rightEar = (rightEar ?: -1f).toDouble(),
                isStable = isStable,
                quality = quality,
                calibrationStage = calibrationStage,
                calibrationProgress = calibrationProgress.toDouble(),
                naturalBaseline = naturalBaseline.toDouble(),
                comfortableMax = comfortableMax.toDouble(),
                maxLeft = maxLeft.toDouble(),
                maxRight = maxRight.toDouble(),
                message = message,
                timestamp = timestampMs.toDouble()
            )
        }
    }

    private fun dispatch(factory: (surfaceId: Int, reactTag: Int) -> Event<*>) {
        val reactContext = view.context as? ReactContext ?: return
        val reactTag = view.id
        if (reactTag <= 0) return
        val dispatcher = UIManagerHelper.getEventDispatcher(reactContext, UIManagerType.FABRIC) ?: return
        val surfaceId = UIManagerHelper.getSurfaceId(view)
        dispatcher.dispatchEvent(factory(surfaceId, reactTag))
    }

    companion object {
        const val EVENT_BLINK_DETECTED = "topBlinkDetected"
        const val EVENT_FACE_STATUS_CHANGE = "topFaceStatusChange"
        const val EVENT_CAMERA_ERROR = "topCameraError"
        const val EVENT_EYE_MEASUREMENT = EyeMeasurementNativeEvent.EVENT_NAME
        const val EVENT_EYE_SHAPE_CAPTURED = EyeShapeCapturedNativeEvent.EVENT_NAME
        const val EVENT_EYE_GAZE = EyeGazeNativeEvent.EVENT_NAME
    }
}
