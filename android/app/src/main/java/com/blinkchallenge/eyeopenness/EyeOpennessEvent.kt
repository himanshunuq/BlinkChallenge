package com.blinkchallenge.eyeopenness

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableMap
import com.facebook.react.uimanager.events.Event

/**
 * Fabric event dispatched for Eye Openness & Symmetry updates, calibration lifecycle, and errors.
 */
class EyeMeasurementNativeEvent(
    surfaceId: Int,
    viewTag: Int,
    private val type: String,
    private val leftOpenness: Double,
    private val rightOpenness: Double,
    private val symmetryDifference: Double,
    private val leftProbability: Double,
    private val rightProbability: Double,
    private val leftEar: Double,
    private val rightEar: Double,
    private val isStable: Boolean,
    private val quality: String,
    private val calibrationStage: String,
    private val calibrationProgress: Double,
    private val naturalBaseline: Double,
    private val comfortableMax: Double,
    private val maxLeft: Double,
    private val maxRight: Double,
    private val message: String,
    private val timestamp: Double
) : Event<EyeMeasurementNativeEvent>(surfaceId, viewTag) {

    override fun getEventName(): String = EVENT_NAME

    override fun getEventData(): WritableMap = Arguments.createMap().apply {
        putString("type", type)
        putDouble("leftOpenness", leftOpenness)
        putDouble("rightOpenness", rightOpenness)
        putDouble("symmetryDifference", symmetryDifference)
        putDouble("leftProbability", leftProbability)
        putDouble("rightProbability", rightProbability)
        putDouble("leftEar", leftEar)
        putDouble("rightEar", rightEar)
        putBoolean("isStable", isStable)
        putString("quality", quality)
        putString("calibrationStage", calibrationStage)
        putDouble("calibrationProgress", calibrationProgress)
        putDouble("naturalBaseline", naturalBaseline)
        putDouble("comfortableMax", comfortableMax)
        putDouble("maxLeft", maxLeft)
        putDouble("maxRight", maxRight)
        putString("message", message)
        putDouble("timestamp", timestamp)
    }

    companion object {
        const val EVENT_NAME = "topEyeMeasurement"
    }
}
