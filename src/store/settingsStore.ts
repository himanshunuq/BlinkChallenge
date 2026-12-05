import { create } from 'zustand';
import { GAME_CONFIG, STORAGE_KEYS } from '../constants/gameConfig';
import { validateDurationSeconds } from '../features/game/scoreCalculator';
import { getStorageItem, setStorageItem } from '../services/storageService';
import type { CameraFacing } from '../types';

export interface PersistedSettings {
  preferredCamera: CameraFacing;
  preferredDuration: number;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  hasSeenTutorial: boolean;
}

interface SettingsState extends PersistedSettings {
  isLoaded: boolean;
  loadSettings: () => Promise<void>;
  setPreferredCamera: (camera: CameraFacing) => Promise<void>;
  setPreferredDuration: (seconds: number) => Promise<void>;
  setSoundEnabled: (enabled: boolean) => Promise<void>;
  setHapticsEnabled: (enabled: boolean) => Promise<void>;
  setHasSeenTutorial: (seen: boolean) => Promise<void>;
}

const DEFAULT_SETTINGS: PersistedSettings = {
  preferredCamera: GAME_CONFIG.defaultCamera,
  preferredDuration: GAME_CONFIG.defaultDurationSeconds,
  soundEnabled: true,
  hapticsEnabled: true,
  hasSeenTutorial: false,
};

async function persistSettings(next: PersistedSettings): Promise<void> {
  await setStorageItem(STORAGE_KEYS.SETTINGS, next);
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...DEFAULT_SETTINGS,
  isLoaded: false,

  loadSettings: async () => {
    const saved = await getStorageItem<Partial<PersistedSettings>>(
      STORAGE_KEYS.SETTINGS,
      {},
    );
    const preferredCamera: CameraFacing =
      saved.preferredCamera === 'back' ? 'back' : 'front';
    let preferredDuration: number = GAME_CONFIG.defaultDurationSeconds;
    if (typeof saved.preferredDuration === 'number') {
      try {
        preferredDuration = validateDurationSeconds(saved.preferredDuration);
      } catch {
        preferredDuration = GAME_CONFIG.defaultDurationSeconds;
      }
    }
    const soundEnabled =
      typeof saved.soundEnabled === 'boolean' ? saved.soundEnabled : true;
    const hapticsEnabled =
      typeof saved.hapticsEnabled === 'boolean' ? saved.hapticsEnabled : true;
    const hasSeenTutorial =
      typeof saved.hasSeenTutorial === 'boolean' ? saved.hasSeenTutorial : false;

    set({
      preferredCamera,
      preferredDuration,
      soundEnabled,
      hapticsEnabled,
      hasSeenTutorial,
      isLoaded: true,
    });
  },

  setPreferredCamera: async (preferredCamera) => {
    set({ preferredCamera });
    const s = get();
    await persistSettings({
      preferredCamera,
      preferredDuration: s.preferredDuration,
      soundEnabled: s.soundEnabled,
      hapticsEnabled: s.hapticsEnabled,
      hasSeenTutorial: s.hasSeenTutorial,
    });
  },

  setPreferredDuration: async (seconds) => {
    const preferredDuration = validateDurationSeconds(seconds);
    set({ preferredDuration });
    const s = get();
    await persistSettings({
      preferredCamera: s.preferredCamera,
      preferredDuration,
      soundEnabled: s.soundEnabled,
      hapticsEnabled: s.hapticsEnabled,
      hasSeenTutorial: s.hasSeenTutorial,
    });
  },

  setSoundEnabled: async (soundEnabled) => {
    set({ soundEnabled });
    const s = get();
    await persistSettings({
      preferredCamera: s.preferredCamera,
      preferredDuration: s.preferredDuration,
      soundEnabled,
      hapticsEnabled: s.hapticsEnabled,
      hasSeenTutorial: s.hasSeenTutorial,
    });
  },

  setHapticsEnabled: async (hapticsEnabled) => {
    set({ hapticsEnabled });
    const s = get();
    await persistSettings({
      preferredCamera: s.preferredCamera,
      preferredDuration: s.preferredDuration,
      soundEnabled: s.soundEnabled,
      hapticsEnabled,
      hasSeenTutorial: s.hasSeenTutorial,
    });
  },

  setHasSeenTutorial: async (hasSeenTutorial) => {
    set({ hasSeenTutorial });
    const s = get();
    await persistSettings({
      preferredCamera: s.preferredCamera,
      preferredDuration: s.preferredDuration,
      soundEnabled: s.soundEnabled,
      hapticsEnabled: s.hapticsEnabled,
      hasSeenTutorial,
    });
  },
}));
