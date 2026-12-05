import { useIsFocused } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  AppState,
  BackHandler,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlinkCamera } from '../components/BlinkCamera';
import { BlinkCounter } from '../components/BlinkCounter';
import { FaceGuide } from '../components/FaceGuide';
import { GameButton } from '../components/GameButton';
import { GameTimer } from '../components/GameTimer';
import { StatusIndicator } from '../components/StatusIndicator';
import { appColors } from '../constants/appColors';
import { GAME_CONFIG } from '../constants/gameConfig';
import { formatEyeProbability } from '../features/blink/blinkUtils';
import {
  triggerBlinkFeedback,
  triggerGameCompleteFeedback,
} from '../services/feedbackService';
import { useGameStore } from '../store/gameStore';
import { useSettingsStore } from '../store/settingsStore';
import type {
  BlinkEventPayload,
  GameCompletionStatus,
  RootStackParamList,
} from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Game'>;

export const GameScreen: React.FC<Props> = ({ navigation }) => {
  const isFocused = useIsFocused();
  const [isAppActive, setIsAppActive] = useState(
    AppState.currentState === 'active',
  );
  const finishingRef = useRef(false);
  const flashOpacity = useRef(new Animated.Value(0)).current;

  const blinkCount = useGameStore((s) => s.blinkCount);
  const selectedDuration = useGameStore((s) => s.selectedDuration);
  const remainingTime = useGameStore((s) => s.remainingTime);
  const isPlaying = useGameStore((s) => s.isPlaying);
  const isPaused = useGameStore((s) => s.isPaused);
  const isCompleted = useGameStore((s) => s.isCompleted);
  const cameraFacing = useGameStore((s) => s.cameraFacing);
  const faceStatus = useGameStore((s) => s.faceStatus);
  const faceStatusMessage = useGameStore((s) => s.faceStatusMessage);
  const detectionStatus = useGameStore((s) => s.detectionStatus);
  const leftEyeProb = useGameStore((s) => s.leftEyeOpenProbability);
  const rightEyeProb = useGameStore((s) => s.rightEyeOpenProbability);
  const cameraError = useGameStore((s) => s.cameraError);
  const nativeResetSignal = useGameStore((s) => s.nativeResetSignal);

  const pauseGame = useGameStore((s) => s.pauseGame);
  const resumeGame = useGameStore((s) => s.resumeGame);
  const tickTimer = useGameStore((s) => s.tickTimer);
  const onNativeBlinkDetected = useGameStore((s) => s.onNativeBlinkDetected);
  const onNativeFaceStatusChange = useGameStore(
    (s) => s.onNativeFaceStatusChange,
  );
  const onNativeCameraError = useGameStore((s) => s.onNativeCameraError);
  const clearCameraError = useGameStore((s) => s.clearCameraError);
  const finishGame = useGameStore((s) => s.finishGame);

  const soundEnabled = useSettingsStore((s) => s.soundEnabled);
  const hapticsEnabled = useSettingsStore((s) => s.hapticsEnabled);

  const handleFinish = useCallback(
    async (status: GameCompletionStatus) => {
      if (finishingRef.current) return;
      finishingRef.current = true;
      triggerGameCompleteFeedback({ soundEnabled, hapticsEnabled });
      const result = await finishGame(status);
      navigation.replace('Result', result);
    },
    [finishGame, hapticsEnabled, navigation, soundEnabled],
  );

  // Monotonic timer polling
  useEffect(() => {
    if (!isPlaying || isPaused || isCompleted) {
      return;
    }
    const interval = setInterval(() => {
      const { justCompleted } = tickTimer();
      if (justCompleted) {
        handleFinish('completed');
      }
    }, GAME_CONFIG.timerTickIntervalMs);

    return () => clearInterval(interval);
  }, [handleFinish, isCompleted, isPaused, isPlaying, tickTimer]);

  // Pause automatically when app goes into background
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      const active = nextState === 'active';
      setIsAppActive(active);
      if (!active && isPlaying && !isPaused && !isCompleted) {
        pauseGame();
      }
    });
    return () => subscription.remove();
  }, [isCompleted, isPaused, isPlaying, pauseGame]);

  // Handle hardware back button during active challenge
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (isPlaying && !isPaused && !isCompleted) {
        pauseGame();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [isCompleted, isPaused, isPlaying, pauseGame]);

  const handleBlink = useCallback(
    (event: BlinkEventPayload) => {
      const accepted = onNativeBlinkDetected(event);
      if (!accepted) return;

      triggerBlinkFeedback({ soundEnabled, hapticsEnabled });
      flashOpacity.setValue(0.85);
      Animated.timing(flashOpacity, {
        toValue: 0,
        duration: 240,
        useNativeDriver: true,
      }).start();
    },
    [flashOpacity, hapticsEnabled, onNativeBlinkDetected, soundEnabled],
  );

  const cameraActive = isFocused && isAppActive && !isCompleted;
  const countingActive = isPlaying && !isPaused && !isCompleted && !cameraError;

  const eyeTrackingLabel =
    detectionStatus === 'tracking'
      ? `Eyes Tracked · L ${formatEyeProbability(leftEyeProb)} / R ${formatEyeProbability(rightEyeProb)}`
      : detectionStatus === 'interrupted'
        ? 'Tracking Paused'
        : detectionStatus === 'error'
          ? 'Camera Interrupted'
          : 'Aligning Eyes';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.cameraContainer}>
        <BlinkCamera
          cameraFacing={cameraFacing}
          isActive={cameraActive}
          countingEnabled={countingActive}
          resetSignal={nativeResetSignal}
          onBlinkDetected={handleBlink}
          onFaceStatusChange={onNativeFaceStatusChange}
          onCameraError={onNativeCameraError}
        />

        <FaceGuide status={faceStatus} />

        {/* Subtle blink flash border feedback */}
        <Animated.View
          pointerEvents="none"
          style={[styles.blinkFlashBorder, { opacity: flashOpacity }]}
        />

        {/* Top HUD */}
        <View style={styles.topHud}>
          <Text style={styles.hudTitle}>BLINK CHALLENGE</Text>
          <View style={styles.hudRow}>
            <GameTimer
              remainingSeconds={remainingTime}
              totalSeconds={selectedDuration}
              isPaused={isPaused}
              size={98}
            />
            <BlinkCounter count={blinkCount} />
          </View>
        </View>

        {/* Bottom Status & Controls */}
        <View style={styles.bottomHud}>
          <StatusIndicator status={faceStatus} message={faceStatusMessage} />
          <View style={styles.trackingBadge}>
            <Text style={styles.trackingText}>{eyeTrackingLabel}</Text>
          </View>

          <View style={styles.actionRow}>
            {isPaused ? (
              <GameButton
                title="Resume"
                onPress={() => {
                  clearCameraError();
                  resumeGame();
                }}
                style={styles.actionBtn}
              />
            ) : (
              <GameButton
                title="Pause"
                variant="secondary"
                onPress={pauseGame}
                style={styles.actionBtn}
              />
            )}
            <GameButton
              title="Stop"
              variant="danger"
              onPress={() => handleFinish('stopped')}
              style={styles.actionBtn}
            />
          </View>
        </View>

        {/* Pause / Camera Interruption Overlay */}
        {(isPaused || cameraError) && !isCompleted ? (
          <View style={styles.pauseOverlay}>
            <View style={styles.pauseCard}>
              <Text style={styles.pauseTitle}>
                {cameraError ? 'Camera Interrupted' : 'Game Paused'}
              </Text>
              <Text style={styles.pauseSubtitle}>
                {cameraError
                  ? cameraError.message
                  : 'Timer is frozen. Resume when you are ready.'}
              </Text>
              <GameButton
                title="Resume Challenge"
                onPress={() => {
                  clearCameraError();
                  resumeGame();
                }}
              />
              <GameButton
                title="End & View Result"
                variant="outline"
                onPress={() => handleFinish('stopped')}
              />
            </View>
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: appColors.background,
  },
  cameraContainer: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#000000',
  },
  blinkFlashBorder: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderWidth: 5,
    borderColor: appColors.primary,
  },
  topHud: {
    position: 'absolute',
    top: 14,
    left: 16,
    right: 16,
    gap: 10,
    alignItems: 'center',
  },
  hudTitle: {
    color: appColors.textPrimary,
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 2.5,
    backgroundColor: appColors.overlayGlass,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
    overflow: 'hidden',
  },
  hudRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bottomHud: {
    position: 'absolute',
    bottom: 18,
    left: 16,
    right: 16,
    gap: 10,
  },
  trackingBadge: {
    alignSelf: 'center',
    backgroundColor: appColors.overlayGlass,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
  },
  trackingText: {
    color: appColors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  actionBtn: {
    flex: 1,
  },
  pauseOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: appColors.overlayDark,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  pauseCard: {
    width: '100%',
    backgroundColor: appColors.surfaceElevated,
    borderRadius: 22,
    padding: 22,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    gap: 12,
  },
  pauseTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: appColors.textPrimary,
    textAlign: 'center',
  },
  pauseSubtitle: {
    fontSize: 14,
    color: appColors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 4,
  },
});
