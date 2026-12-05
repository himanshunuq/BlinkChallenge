import { getStorageItem, setStorageItem } from '../../services/storageService';
import type { GazeSessionSummary } from '../../types';

const GAZE_HISTORY_KEY = '@blink_challenge/gaze_history_v1';
const MAX_GAZE_SESSIONS = 40;

export async function loadGazeHistory(): Promise<GazeSessionSummary[]> {
  const items = await getStorageItem<GazeSessionSummary[]>(GAZE_HISTORY_KEY, []);
  return Array.isArray(items) ? items : [];
}

export async function saveGazeSession(
  session: GazeSessionSummary,
): Promise<GazeSessionSummary[]> {
  const existing = await loadGazeHistory();
  const updated = [session, ...existing].slice(0, MAX_GAZE_SESSIONS);
  await setStorageItem(GAZE_HISTORY_KEY, updated);
  return updated;
}
