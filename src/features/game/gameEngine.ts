import type {
  BlinkEventPayload,
  CameraFacing,
  GameCompletionStatus,
  GameSession,
} from '../../types';
import {
  calculateBlinksPerMinute,
  validateDurationSeconds,
} from './scoreCalculator';
import { type MonotonicClock, TimerManager, type TimerSnapshot } from './timerManager';

export interface GameEngineState {
  blinkCount: number;
  selectedDuration: number;
  remainingTime: number;
  elapsedTime: number;
  isPlaying: boolean;
  isPaused: boolean;
  isCompleted: boolean;
  cameraFacing: CameraFacing;
}

function createSessionId(): string {
  return `blink_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Independent game session coordinator separating timer/score rules from camera detection.
 */
export class GameEngine {
  private readonly timer: TimerManager;
  private state: GameEngineState;

  constructor(clock?: MonotonicClock) {
    this.timer = new TimerManager(clock);
    this.state = {
      blinkCount: 0,
      selectedDuration: 30,
      remainingTime: 30,
      elapsedTime: 0,
      isPlaying: false,
      isPaused: false,
      isCompleted: false,
      cameraFacing: 'front',
    };
  }

  getState(): GameEngineState {
    return { ...this.state };
  }

  startGame(durationSeconds: number, cameraFacing: CameraFacing): GameEngineState {
    const validDuration = validateDurationSeconds(durationSeconds);
    const snapshot = this.timer.start(validDuration);

    this.state = {
      blinkCount: 0,
      selectedDuration: validDuration,
      remainingTime: snapshot.remainingSeconds,
      elapsedTime: snapshot.elapsedSeconds,
      isPlaying: true,
      isPaused: false,
      isCompleted: false,
      cameraFacing,
    };

    return this.getState();
  }

  pauseGame(): GameEngineState {
    if (!this.state.isPlaying || this.state.isPaused || this.state.isCompleted) {
      return this.getState();
    }
    const snapshot = this.timer.pause();
    this.state = {
      ...this.state,
      remainingTime: snapshot.remainingSeconds,
      elapsedTime: snapshot.elapsedSeconds,
      isPaused: true,
    };
    return this.getState();
  }

  resumeGame(): GameEngineState {
    if (!this.state.isPlaying || !this.state.isPaused || this.state.isCompleted) {
      return this.getState();
    }
    const snapshot = this.timer.resume();
    this.state = {
      ...this.state,
      remainingTime: snapshot.remainingSeconds,
      elapsedTime: snapshot.elapsedSeconds,
      isPaused: false,
    };
    return this.getState();
  }

  tick(): { state: GameEngineState; snapshot: TimerSnapshot; justCompleted: boolean } {
    if (!this.state.isPlaying || this.state.isCompleted) {
      const snapshot = this.timer.getSnapshot();
      return { state: this.getState(), snapshot, justCompleted: false };
    }

    const snapshot = this.timer.getSnapshot();
    const justCompleted = snapshot.isCompleted && !this.state.isCompleted;

    this.state = {
      ...this.state,
      remainingTime: snapshot.remainingSeconds,
      elapsedTime: snapshot.elapsedSeconds,
      isPlaying: !snapshot.isCompleted,
      isPaused: snapshot.isPaused,
      isCompleted: snapshot.isCompleted,
    };

    return { state: this.getState(), snapshot, justCompleted };
  }

  /**
   * Accepts an authoritative native blink event only during active, unpaused gameplay.
   */
  handleNativeBlink(event: BlinkEventPayload): {
    accepted: boolean;
    state: GameEngineState;
  } {
    if (
      !this.state.isPlaying ||
      this.state.isPaused ||
      this.state.isCompleted
    ) {
      return { accepted: false, state: this.getState() };
    }

    const snapshot = this.timer.getSnapshot();
    if (snapshot.isCompleted) {
      this.state = {
        ...this.state,
        remainingTime: 0,
        elapsedTime: snapshot.elapsedSeconds,
        isPlaying: false,
        isCompleted: true,
      };
      return { accepted: false, state: this.getState() };
    }

    const authoritativeCount = Math.max(0, Math.floor(event.count));
    if (authoritativeCount <= this.state.blinkCount) {
      return { accepted: false, state: this.getState() };
    }

    this.state = {
      ...this.state,
      blinkCount: authoritativeCount,
    };

    return { accepted: true, state: this.getState() };
  }

  completeGame(completionStatus: GameCompletionStatus = 'completed'): GameSession {
    const snapshot = this.timer.stop();
    const activeDuration =
      completionStatus === 'completed'
        ? this.state.selectedDuration
        : Math.max(0.5, snapshot.elapsedSeconds);

    const blinksPerMinute = calculateBlinksPerMinute(
      this.state.blinkCount,
      activeDuration,
    );

    this.state = {
      ...this.state,
      remainingTime: snapshot.remainingSeconds,
      elapsedTime: activeDuration,
      isPlaying: false,
      isPaused: false,
      isCompleted: true,
    };

    return {
      id: createSessionId(),
      date: new Date().toISOString(),
      duration: this.state.selectedDuration,
      activeDuration: Math.round(activeDuration * 10) / 10,
      blinkCount: this.state.blinkCount,
      blinksPerMinute,
      cameraFacing: this.state.cameraFacing,
      completionStatus,
    };
  }
}
