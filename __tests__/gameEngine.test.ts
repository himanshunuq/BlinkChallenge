import { GameEngine } from '../src/features/game/gameEngine';
import {
  calculateBlinksPerMinute,
  evaluateBestScore,
  validateDurationSeconds,
} from '../src/features/game/scoreCalculator';

describe('GameEngine & ScoreCalculator', () => {
  test('validates duration bounds', () => {
    expect(validateDurationSeconds(30)).toBe(30);
    expect(() => validateDurationSeconds(2)).toThrow();
    expect(() => validateDurationSeconds(999)).toThrow();
    expect(() => validateDurationSeconds(Number.NaN)).toThrow();
  });

  test('computes blinks per minute from active duration', () => {
    expect(calculateBlinksPerMinute(45, 60)).toBe(45);
    expect(calculateBlinksPerMinute(15, 30)).toBe(30);
    expect(calculateBlinksPerMinute(0, 30)).toBe(0);
    expect(calculateBlinksPerMinute(10, 0)).toBe(0);
  });

  test('evaluates personal best comparison', () => {
    expect(evaluateBestScore(25, 20)).toEqual({ bestScore: 25, isNewBest: true });
    expect(evaluateBestScore(20, 20)).toEqual({ bestScore: 20, isNewBest: false });
    expect(evaluateBestScore(12, 20)).toEqual({ bestScore: 20, isNewBest: false });
  });

  test('pause freezes active time and resume continues accurately', () => {
    let nowMs = 1000;
    const engine = new GameEngine(() => nowMs);

    engine.startGame(30, 'front');
    nowMs += 10000; // 10s elapsed
    expect(engine.handleNativeBlink({ type: 'blinkDetected', count: 8, timestamp: 1 }).accepted).toBe(true);

    engine.pauseGame();
    // Paused for 25 seconds — must NOT advance elapsed or accept blinks
    nowMs += 25000;
    expect(engine.handleNativeBlink({ type: 'blinkDetected', count: 9, timestamp: 2 }).accepted).toBe(false);
    const pausedTick = engine.tick();
    expect(pausedTick.state.remainingTime).toBe(20);
    expect(pausedTick.state.elapsedTime).toBe(10);

    engine.resumeGame();
    nowMs += 20000; // remaining 20s finishes
    const endTick = engine.tick();
    expect(endTick.justCompleted).toBe(true);
    expect(endTick.state.isCompleted).toBe(true);
    expect(endTick.state.remainingTime).toBe(0);

    // Late native events after completion must be ignored
    expect(engine.handleNativeBlink({ type: 'blinkDetected', count: 10, timestamp: 3 }).accepted).toBe(false);

    const session = engine.completeGame('completed');
    expect(session.blinkCount).toBe(8);
    expect(session.activeDuration).toBe(30);
    expect(session.blinksPerMinute).toBe(16);
  });

  test('early stop calculates BPM over actual active duration', () => {
    let nowMs = 5000;
    const engine = new GameEngine(() => nowMs);

    engine.startGame(60, 'back');
    nowMs += 15000;
    engine.handleNativeBlink({ type: 'blinkDetected', count: 10, timestamp: 1 });

    const session = engine.completeGame('stopped');
    expect(session.completionStatus).toBe('stopped');
    expect(session.duration).toBe(60);
    expect(session.activeDuration).toBe(15);
    expect(session.blinksPerMinute).toBe(40);
    expect(session.cameraFacing).toBe('back');
  });
});
