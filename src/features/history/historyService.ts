import { GAME_CONFIG, STORAGE_KEYS } from '../../constants/gameConfig';
import {
  getStorageItem,
  removeStorageItem,
  setStorageItem,
} from '../../services/storageService';
import type { GameSession } from '../../types';

export async function loadGameHistory(): Promise<GameSession[]> {
  const sessions = await getStorageItem<GameSession[]>(STORAGE_KEYS.HISTORY, []);
  if (!Array.isArray(sessions)) {
    return [];
  }
  return [...sessions].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );
}

export async function loadBestScore(): Promise<number> {
  const score = await getStorageItem<number>(STORAGE_KEYS.BEST_SCORE, 0);
  return typeof score === 'number' && Number.isFinite(score) && score >= 0
    ? Math.floor(score)
    : 0;
}

export async function saveGameSession(session: GameSession): Promise<{
  history: GameSession[];
  bestScore: number;
  persisted: boolean;
}> {
  const existing = await loadGameHistory();
  const updated = [session, ...existing].slice(0, GAME_CONFIG.maxHistorySessions);

  const currentBest = await loadBestScore();
  const nextBest = Math.max(currentBest, session.blinkCount);

  const historySaved = await setStorageItem(STORAGE_KEYS.HISTORY, updated);
  const bestSaved = await setStorageItem(STORAGE_KEYS.BEST_SCORE, nextBest);

  return {
    history: updated,
    bestScore: nextBest,
    persisted: historySaved && bestSaved,
  };
}

export async function clearGameHistory(): Promise<boolean> {
  const historyCleared = await removeStorageItem(STORAGE_KEYS.HISTORY);
  const bestCleared = await removeStorageItem(STORAGE_KEYS.BEST_SCORE);
  return historyCleared && bestCleared;
}
