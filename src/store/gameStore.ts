import { create } from 'zustand';
import { GAME_CONFIG } from '../constants/gameConfig';
import { GameEngine } from '../features/game/gameEngine';
import {
  evaluateBestScore,
  validateDurationSeconds,
} from '../features/game/scoreCalculator';
import {
  clearGameHistory,
  loadBestScore,
  loadGameHistory,
  saveGameSession,
} from '../features/history/historyService';
import type {
  BlinkEventPayload,
  CameraErrorPayload,
  CameraFacing,
  DetectionStatus,
  FaceStatusPayload,
  FaceStatusType,
  GameCompletionStatus,
  GameSession,
  PermissionStatus,
} from '../types';

export interface GameStoreState {
  blinkCount: number;
  selectedDuration: number;
  remainingTime: number;
  elapsedTime: number;
  isPlaying: boolean;
  isPaused: boolean;
  isCompleted: boolean;
  cameraFacing: CameraFacing;
  faceStatus: FaceStatusType;
  faceStatusMessage: string;
  detectionStatus: DetectionStatus;
  permissionStatus: PermissionStatus;
  calibrationReady: boolean;
  calibrationProgress: number;
  leftEyeOpenProbability: number;
  rightEyeOpenProbability: number;
  currentScore: number;
  bestScore: number;
  lastSession: GameSession | null;
  history: GameSession[];
  cameraError: CameraErrorPayload | null;
  nativeResetSignal: number;
  storageError: string | null;

  hydrateData: () => Promise<void>;
  setSelectedDuration: (seconds: number) => void;
  setCameraFacing: (facing: CameraFacing) => void;
  setPermissionStatus: (status: PermissionStatus) => void;
  clearCameraError: () => void;
  triggerNativeReset: () => void;
  startGame: () => void;
  pauseGame: () => void;
  resumeGame: () => void;
  tickTimer: () => { justCompleted: boolean };
  onNativeBlinkDetected: (event: BlinkEventPayload) => boolean;
  onNativeFaceStatusChange: (event: FaceStatusPayload) => void;
  onNativeCameraError: (event: CameraErrorPayload) => void;
  finishGame: (status?: GameCompletionStatus) => Promise<{
    session: GameSession;
    previousBest: number;
    isNewBest: boolean;
  }>;
  clearAllHistory: () => Promise<boolean>;
}

const engine = new GameEngine();

export const useGameStore = create<GameStoreState>((set, get) => ({
  blinkCount: 0,
  selectedDuration: GAME_CONFIG.defaultDurationSeconds,
  remainingTime: GAME_CONFIG.defaultDurationSeconds,
  elapsedTime: 0,
  isPlaying: false,
  isPaused: false,
  isCompleted: false,
  cameraFacing: GAME_CONFIG.defaultCamera,
  faceStatus: 'searching',
  faceStatusMessage: 'Searching for face...',
  detectionStatus: 'idle',
  permissionStatus: 'unknown',
  calibrationReady: false,
  calibrationProgress: 0,
  leftEyeOpenProbability: -1,
  rightEyeOpenProbability: -1,
  currentScore: 0,
  bestScore: 0,
  lastSession: null,
  history: [],
  cameraError: null,
  nativeResetSignal: 0,
  storageError: null,

  hydrateData: async () => {
    try {
      const [history, bestScore] = await Promise.all([
        loadGameHistory(),
        loadBestScore(),
      ]);
      set({
        history,
        bestScore,
        lastSession: history[0] ?? null,
        storageError: null,
      });
    } catch {
      set({ storageError: 'Unable to load saved game history.' });
    }
  },

  setSelectedDuration: (seconds) => {
    const valid = validateDurationSeconds(seconds);
    set({
      selectedDuration: valid,
      remainingTime: valid,
    });
  },

  setCameraFacing: (cameraFacing) => {
    set({
      cameraFacing,
      faceStatus: 'searching',
      faceStatusMessage: 'Searching for face...',
      calibrationReady: false,
      calibrationProgress: 0,
      cameraError: null,
    });
  },

  setPermissionStatus: (permissionStatus) => {
    set({ permissionStatus });
  },

  clearCameraError: () => {
    set({ cameraError: null });
  },

  triggerNativeReset: () => {
    set((state) => ({
      nativeResetSignal: state.nativeResetSignal + 1,
      calibrationReady: false,
      calibrationProgress: 0,
    }));
  },

  startGame: () => {
    const { selectedDuration, cameraFacing } = get();
    const nextState = engine.startGame(selectedDuration, cameraFacing);
    set((state) => ({
      blinkCount: nextState.blinkCount,
      currentScore: nextState.blinkCount,
      remainingTime: nextState.remainingTime,
      elapsedTime: nextState.elapsedTime,
      isPlaying: nextState.isPlaying,
      isPaused: nextState.isPaused,
      isCompleted: nextState.isCompleted,
      detectionStatus: 'tracking',
      cameraError: null,
      nativeResetSignal: state.nativeResetSignal + 1,
    }));
  },

  pauseGame: () => {
    const nextState = engine.pauseGame();
    set({
      remainingTime: nextState.remainingTime,
      elapsedTime: nextState.elapsedTime,
      isPaused: nextState.isPaused,
      detectionStatus: 'interrupted',
    });
  },

  resumeGame: () => {
    const nextState = engine.resumeGame();
    set({
      remainingTime: nextState.remainingTime,
      elapsedTime: nextState.elapsedTime,
      isPaused: nextState.isPaused,
      detectionStatus: 'tracking',
      cameraError: null,
    });
  },

  tickTimer: () => {
    const { state: nextState, justCompleted } = engine.tick();
    set({
      remainingTime: nextState.remainingTime,
      elapsedTime: nextState.elapsedTime,
      isPlaying: nextState.isPlaying,
      isPaused: nextState.isPaused,
      isCompleted: nextState.isCompleted,
    });
    return { justCompleted };
  },

  onNativeBlinkDetected: (event) => {
    const { accepted, state: nextState } = engine.handleNativeBlink(event);
    if (accepted) {
      set({
        blinkCount: nextState.blinkCount,
        currentScore: nextState.blinkCount,
      });
    }
    return accepted;
  },

  onNativeFaceStatusChange: (event) => {
    const detectionStatus: DetectionStatus =
      event.type === 'faceDetected'
        ? 'tracking'
        : event.type === 'cameraReady'
          ? 'ready'
          : event.type === 'detectionUnavailable'
            ? 'interrupted'
            : 'initializing';

    set({
      faceStatus: event.type,
      faceStatusMessage: event.message,
      calibrationReady: event.calibrationReady,
      calibrationProgress: event.calibrationProgress,
      leftEyeOpenProbability: event.leftEyeOpenProbability,
      rightEyeOpenProbability: event.rightEyeOpenProbability,
      detectionStatus,
      cameraError: null,
    });
  },

  onNativeCameraError: (event) => {
    const state = get();
    if (state.isPlaying && !state.isPaused && !state.isCompleted) {
      const paused = engine.pauseGame();
      set({
        isPaused: paused.isPaused,
        remainingTime: paused.remainingTime,
        elapsedTime: paused.elapsedTime,
      });
    }
    set({
      cameraError: event,
      detectionStatus: 'error',
      calibrationReady: false,
      calibrationProgress: 0,
    });
  },

  finishGame: async (status = 'completed') => {
    const previousBest = get().bestScore;
    const session = engine.completeGame(status);
    const { bestScore: evaluatedBest, isNewBest } = evaluateBestScore(
      session.blinkCount,
      previousBest,
    );

    const saved = await saveGameSession(session);
    set({
      isPlaying: false,
      isPaused: false,
      isCompleted: true,
      elapsedTime: session.activeDuration,
      blinkCount: session.blinkCount,
      currentScore: session.blinkCount,
      bestScore: Math.max(evaluatedBest, saved.bestScore),
      lastSession: session,
      history: saved.history,
      storageError: saved.persisted
        ? null
        : 'Unable to save session to local storage.',
    });

    return {
      session,
      previousBest,
      isNewBest,
    };
  },

  clearAllHistory: async () => {
    const cleared = await clearGameHistory();
    if (cleared) {
      set({
        history: [],
        bestScore: 0,
        lastSession: null,
        storageError: null,
      });
    } else {
      set({ storageError: 'Failed to clear game history.' });
    }
    return cleared;
  },
}));
