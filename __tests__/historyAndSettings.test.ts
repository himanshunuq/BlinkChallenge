import AsyncStorage from '@react-native-async-storage/async-storage';
import { useGameStore } from '../src/store/gameStore';
import { useSettingsStore } from '../src/store/settingsStore';

describe('History, Settings, and Store Integration', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await useGameStore.getState().clearAllHistory();
  });

  test('persists and restores settings across reloads', async () => {
    const settings = useSettingsStore.getState();
    await settings.setPreferredCamera('back');
    await settings.setPreferredDuration(60);
    await settings.setSoundEnabled(false);
    await settings.setHapticsEnabled(false);

    await useSettingsStore.getState().loadSettings();
    const loaded = useSettingsStore.getState();
    expect(loaded.preferredCamera).toBe('back');
    expect(loaded.preferredDuration).toBe(60);
    expect(loaded.soundEnabled).toBe(false);
    expect(loaded.hapticsEnabled).toBe(false);
  });

  test('game store handles start, native blinks, camera error pause, and history persistence', async () => {
    const store = useGameStore.getState();
    store.setCameraFacing('front');
    store.setSelectedDuration(30);
    store.startGame();

    expect(useGameStore.getState().isPlaying).toBe(true);

    const accepted = useGameStore.getState().onNativeBlinkDetected({
      type: 'blinkDetected',
      count: 14,
      timestamp: Date.now(),
    });
    expect(accepted).toBe(true);
    expect(useGameStore.getState().blinkCount).toBe(14);

    // Camera interruption pauses active gameplay
    useGameStore.getState().onNativeCameraError({
      type: 'cameraError',
      code: 'CAMERA_IN_USE',
      message: 'Camera busy',
    });
    expect(useGameStore.getState().isPaused).toBe(true);

    useGameStore.getState().resumeGame();
    expect(useGameStore.getState().isPaused).toBe(false);

    const result = await useGameStore.getState().finishGame('completed');
    expect(result.session.blinkCount).toBe(14);
    expect(result.isNewBest).toBe(true);

    await useGameStore.getState().hydrateData();
    const hydrated = useGameStore.getState();
    expect(hydrated.history.length).toBe(1);
    expect(hydrated.bestScore).toBe(14);
  });
});
