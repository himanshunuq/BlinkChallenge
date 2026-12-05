package com.blinkchallenge.eyegaze

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableMap
import com.facebook.react.uimanager.events.Event

/**
 * Fabric event dispatched for Eye Gaze Tracking direction updates, calibration, and errors.
 */
class EyeGazeNativeEvent(
    surfaceId: Int,
    viewTag: Int,
    private val type: String,
    private val direction: String,
    private val quality: String,
    private val leftEyeAvailable: Boolean,
    private val rightEyeAvailable: Boolean,
    private val normX: Double,
    private val normY: Double,
    private val calibrationStage: String,
    private val calibrationProgress: Double,
    private val message: String,
    private val timestamp: Double
) : Event<EyeGazeNativeEvent>(surfaceId, viewTag) {

    override fun getEventName(): String = EVENT_NAME

    override fun getEventData(): WritableMap = Arguments.createMap().apply {
        putString("type", type)
        putString("direction", direction)
        putString("quality", quality)
        putBoolean("leftEyeAvailable", leftEyeAvailable)
        putBoolean("rightEyeAvailable", rightEyeAvailable)
        putDouble("normX", normX)
        putDouble("normY", normY)
        putString("calibrationStage", calibrationStage)
        putDouble("calibrationProgress", calibrationProgress)
        putString("message", message)
        putDouble("timestamp", timestamp)
    }

    companion object {
        const val EVENT_NAME = "topEyeGaze"
    }
}
