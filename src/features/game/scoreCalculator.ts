import { GAME_CONFIG } from '../../constants/gameConfig';
import type { GameSession } from '../../types';

/**
 * Calculates Blinks Per Minute (BPM) from valid blinks and actual active gameplay seconds.
 * Formula: BPM = (Valid Blinks / Actual Active Game Duration) * 60
 */
export function calculateBlinksPerMinute(
  validBlinks: number,
  activeDurationSeconds: number,
): number {
  if (
    !Number.isFinite(validBlinks) ||
    !Number.isFinite(activeDurationSeconds) ||
    validBlinks <= 0 ||
    activeDurationSeconds <= 0
  ) {
    return 0;
  }

  const bpm = (validBlinks / activeDurationSeconds) * 60;
  return Math.round(bpm * 10) / 10;
}

export function validateDurationSeconds(durationSeconds: number): number {
  if (!Number.isFinite(durationSeconds)) {
    throw new Error('Duration must be a finite number.');
  }
  const rounded = Math.round(durationSeconds);
  if (
    rounded < GAME_CONFIG.minCustomDurationSeconds ||
    rounded > GAME_CONFIG.maxCustomDurationSeconds
  ) {
    throw new Error(
      `Duration must be between ${GAME_CONFIG.minCustomDurationSeconds} and ${GAME_CONFIG.maxCustomDurationSeconds} seconds.`,
    );
  }
  return rounded;
}

export function evaluateBestScore(
  blinkCount: number,
  previousBest: number,
): { bestScore: number; isNewBest: boolean } {
  const safeCurrent = Math.max(0, Math.floor(blinkCount));
  const safePrev = Math.max(0, Math.floor(previousBest));
  if (safeCurrent > safePrev) {
    return { bestScore: safeCurrent, isNewBest: true };
  }
  return { bestScore: safePrev, isNewBest: false };
}

export function getBestSessionBlinkCount(sessions: GameSession[]): number {
  return sessions.reduce(
    (max, session) => Math.max(max, session.blinkCount),
    0,
  );
}
