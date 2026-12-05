package com.blinkchallenge.eyeshape

/**
 * The eight eye shape categories supported by the reference guide and analyzer.
 */
enum class EyeShapeCategory(val displayName: String, val isGeometricallyObservable: Boolean) {
    ALMOND("Almond", true),
    ROUND("Round", true),
    MONOLID("Monolid", false),
    HOODED("Hooded", false),
    UPTURNED("Upturned", true),
    DOWNTURNED("Downturned", true),
    DEEP_SET("Deep-set", false),
    PROTRUDING("Protruding", false),
    UNCERTAIN("Unable to determine reliably", false)
}

/**
 * Observable 2D geometric measurements for a single eye.
 */
data class EyeGeometricMetrics(
    val aspectRatio: Float,
    val canthalTiltDegrees: Float,
    val widthPx: Float,
    val heightPx: Float,
    val openProbability: Float?
)

/**
 * Result of analyzing a single captured face image for eye shape characteristics.
 */
data class EyeShapeAnalysisResult(
    val isReliable: Boolean,
    val primaryShape: String,
    val secondaryCharacteristics: List<String>,
    val leftEyeResult: String,
    val rightEyeResult: String,
    val imageQuality: String,
    val explanation: String,
    val limitationNote: String,
    val leftMetrics: EyeGeometricMetrics?,
    val rightMetrics: EyeGeometricMetrics?
)
