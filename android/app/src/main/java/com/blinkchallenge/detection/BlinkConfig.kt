package com.blinkchallenge.detection

/**
 * Configurable parameters for the blink detection state machine and face framing validation.
 * Default thresholds are initial baseline values per the PRD and can be tuned via configuration.
 */
data class BlinkConfig(
    val closeThreshold: Float = 0.25f,
    val openThreshold: Float = 0.75f,
    val minimumClosedDurationMs: Long = 40L,
    val maximumClosedDurationMs: Long = 500L,
    val minimumOpenDurationMs: Long = 50L,
    /**
     * Exponential moving average factor in (0f, 1f].
     * 1.0f uses raw ML Kit probabilities with threshold hysteresis; lower values apply temporal smoothing.
     */
    val smoothingAlpha: Float = 1.0f,
    /**
     * Maximum allowed probability difference between left and right eyes during a bilateral blink.
     * Prevents single-eye winks from triggering a valid blink count.
     */
    val asymmetryMaxDifference: Float = 0.45f,
    /**
     * Normalized center tolerance (fraction of frame width/height from center) for framing guidance.
     */
    val centerToleranceRatio: Float = 0.28f,
    /**
     * Minimum face bounding box width ratio relative to frame width.
     */
    val minimumFaceWidthRatio: Float = 0.18f,
    /**
     * Minimum average luma [0..255] below which low-light warning is reported.
     */
    val minimumLumaThreshold: Float = 40f,
    /**
     * Minimum consecutive valid open-eye frames required during calibration baseline checks.
     */
    val calibrationOpenFramesRequired: Int = 6
) {
    init {
        require(closeThreshold in 0f..1f) { "closeThreshold must be in [0, 1]" }
        require(openThreshold in 0f..1f) { "openThreshold must be in [0, 1]" }
        require(closeThreshold < openThreshold) { "closeThreshold must be < openThreshold" }
        require(minimumClosedDurationMs >= 0L) { "minimumClosedDurationMs must be >= 0" }
        require(maximumClosedDurationMs >= minimumClosedDurationMs) {
            "maximumClosedDurationMs must be >= minimumClosedDurationMs"
        }
        require(minimumOpenDurationMs >= 0L) { "minimumOpenDurationMs must be >= 0" }
        require(smoothingAlpha > 0f && smoothingAlpha <= 1f) {
            "smoothingAlpha must be in (0, 1]"
        }
        require(asymmetryMaxDifference in 0f..1f) { "asymmetryMaxDifference must be in [0, 1]" }
    }
}
