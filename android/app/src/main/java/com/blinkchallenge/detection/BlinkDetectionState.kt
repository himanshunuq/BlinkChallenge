package com.blinkchallenge.detection

/**
 * Finite state machine phases for an eye-blink cycle:
 * OPEN -> CLOSING -> CLOSED -> REOPENING -> OPEN.
 */
enum class BlinkState {
    OPEN,
    CLOSING,
    CLOSED,
    REOPENING
}
