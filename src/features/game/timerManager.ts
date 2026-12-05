export type MonotonicClock = () => number;

let lastFallbackNow = 0;

export const defaultMonotonicClock: MonotonicClock = () => {
  const perf = (globalThis as { performance?: { now?: () => number } }).performance;
  if (perf && typeof perf.now === 'function') {
    return perf.now();
  }
  const now = Date.now();
  if (now > lastFallbackNow) {
    lastFallbackNow = now;
  }
  return lastFallbackNow;
};

export interface TimerSnapshot {
  durationMs: number;
  elapsedMs: number;
  remainingMs: number;
  remainingSeconds: number;
  elapsedSeconds: number;
  isRunning: boolean;
  isPaused: boolean;
  isCompleted: boolean;
}

/**
 * Monotonic gameplay timer that freezes accurately across pauses and app backgrounding.
 */
export class TimerManager {
  private readonly now: MonotonicClock;
  private durationMs = 0;
  private accumulatedActiveMs = 0;
  private segmentStartMs: number | null = null;
  private isPaused = false;
  private isCompleted = false;

  constructor(clock: MonotonicClock = defaultMonotonicClock) {
    this.now = clock;
  }

  start(durationSeconds: number): TimerSnapshot {
    if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
      throw new Error('Timer duration must be greater than zero.');
    }
    this.durationMs = Math.round(durationSeconds * 1000);
    this.accumulatedActiveMs = 0;
    this.segmentStartMs = this.now();
    this.isPaused = false;
    this.isCompleted = false;
    return this.getSnapshot();
  }

  pause(): TimerSnapshot {
    if (this.isCompleted || this.isPaused || this.segmentStartMs === null) {
      return this.getSnapshot();
    }
    const current = this.now();
    this.accumulatedActiveMs += Math.max(0, current - this.segmentStartMs);
    this.segmentStartMs = null;
    this.isPaused = true;
    return this.getSnapshot();
  }

  resume(): TimerSnapshot {
    if (this.isCompleted || !this.isPaused) {
      return this.getSnapshot();
    }
    this.segmentStartMs = this.now();
    this.isPaused = false;
    return this.getSnapshot();
  }

  stop(): TimerSnapshot {
    if (this.segmentStartMs !== null && !this.isPaused && !this.isCompleted) {
      const current = this.now();
      this.accumulatedActiveMs = Math.min(
        this.durationMs,
        this.accumulatedActiveMs + Math.max(0, current - this.segmentStartMs),
      );
      this.segmentStartMs = null;
    }
    this.isPaused = false;
    this.isCompleted = true;
    return this.getSnapshot();
  }

  getSnapshot(): TimerSnapshot {
    let rawElapsedMs = this.accumulatedActiveMs;
    if (this.segmentStartMs !== null && !this.isPaused && !this.isCompleted) {
      rawElapsedMs += Math.max(0, this.now() - this.segmentStartMs);
    }

    const elapsedMs = Math.min(this.durationMs, Math.max(0, rawElapsedMs));
    const remainingMs = Math.max(0, this.durationMs - elapsedMs);

    if (this.durationMs > 0 && remainingMs === 0 && !this.isCompleted) {
      this.accumulatedActiveMs = this.durationMs;
      this.segmentStartMs = null;
      this.isPaused = false;
      this.isCompleted = true;
    }

    return {
      durationMs: this.durationMs,
      elapsedMs,
      remainingMs,
      remainingSeconds: Math.ceil(remainingMs / 1000),
      elapsedSeconds: Math.round((elapsedMs / 1000) * 100) / 100,
      isRunning: !this.isPaused && !this.isCompleted && this.durationMs > 0,
      isPaused: this.isPaused,
      isCompleted: this.isCompleted,
    };
  }
}
