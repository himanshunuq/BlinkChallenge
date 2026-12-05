import type { CameraFacing } from '../types';

export const PRESET_DURATIONS_SECONDS = [15, 30, 60, 120] as const;

export const GAME_CONFIG = {
  defaultCamera: 'front' as CameraFacing,
  defaultDurationSeconds: 30,
  minCustomDurationSeconds: 5,
  maxCustomDurationSeconds: 600,
  calibrationCountdownSeconds: 3,
  calibrationTimeoutMs: 18000,
  timerTickIntervalMs: 100,
  maxHistorySessions: 100,
  appVersion: '1.0.0',
} as const;

export const STORAGE_KEYS = {
  HISTORY: '@blink_challenge/history_v1',
  BEST_SCORE: '@blink_challenge/best_score_v1',
  SETTINGS: '@blink_challenge/settings_v1',
} as const;
