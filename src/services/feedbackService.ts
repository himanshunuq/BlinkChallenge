import { NativeModules, Platform, Vibration } from 'react-native';

interface NativeFeedbackModule {
  playBlinkCue?: () => void;
  playCompleteCue?: () => void;
  playCountdownTick?: () => void;
}

const nativeFeedback: NativeFeedbackModule | undefined =
  NativeModules.FeedbackModule;

export function triggerBlinkFeedback(options: {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
}): void {
  if (options.soundEnabled) {
    try {
      nativeFeedback?.playBlinkCue?.();
    } catch {
      // Ignore audio failures
    }
  }
  if (options.hapticsEnabled && Platform.OS === 'android') {
    try {
      Vibration.vibrate(18);
    } catch {
      // Ignore vibration failures
    }
  }
}

export function triggerCountdownFeedback(options: {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
}): void {
  if (options.soundEnabled) {
    try {
      nativeFeedback?.playCountdownTick?.();
    } catch {
      // Ignore audio failures
    }
  }
  if (options.hapticsEnabled && Platform.OS === 'android') {
    try {
      Vibration.vibrate(12);
    } catch {
      // Ignore vibration failures
    }
  }
}

export function triggerGameCompleteFeedback(options: {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
}): void {
  if (options.soundEnabled) {
    try {
      nativeFeedback?.playCompleteCue?.();
    } catch {
      // Ignore audio failures
    }
  }
  if (options.hapticsEnabled && Platform.OS === 'android') {
    try {
      Vibration.vibrate([0, 35, 50, 50]);
    } catch {
      // Ignore vibration failures
    }
  }
}
