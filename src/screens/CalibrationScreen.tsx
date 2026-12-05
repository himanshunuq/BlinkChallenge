import { useIsFocused } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlinkCamera } from '../components/BlinkCamera';
import { FaceGuide } from '../components/FaceGuide';
import { GameButton } from '../components/GameButton';
import { StatusIndicator } from '../components/StatusIndicator';
import { appColors } from '../constants/appColors';
import { GAME_CONFIG } from '../constants/gameConfig';
import { formatEyeProbability } from '../features/blink/blinkUtils';
import { triggerCountdownFeedback } from '../services/feedbackService';
import { useGameStore } from '../store/gameStore';
import { useSettingsStore } from '../store/settingsStore';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Calibration'>;

export const CalibrationScreen: React.FC<Props> = ({ navigation }) => {
  const isFocused = useIsFocused();
  const cameraFacing = useGameStore((s) => s.cameraFacing);
  const faceStatus = useGameStore((s) => s.faceStatus);
  const faceStatusMessage = useGameStore((s) => s.faceStatusMessage);
  const calibrationReady = useGameStore((s) => s.calibrationReady);
  const calibrationProgress = useGameStore((s) => s.calibrationProgress);
  const leftEyeProb = useGameStore((s) => s.leftEyeOpenProbability);
  const rightEyeProb = useGameStore((s) => s.rightEyeOpenProbability);
  const cameraError = useGameStore((s) => s.cameraError);
  const nativeResetSignal = useGameStore((s) => s.nativeResetSignal);
  const triggerNativeReset = useGameStore((s) => s.triggerNativeReset);
  const onNativeFaceStatusChange = useGameStore(
    (s) => s.onNativeFaceStatusChange,
  );
  const onNativeCameraError = useGameStore((s) => s.onNativeCameraError);
  const startGame = useGameStore((s) => s.startGame);

  const soundEnabled = useSettingsStore((s) => s.soundEnabled);
  const hapticsEnabled = useSettingsStore((s) => s.hapticsEnabled);

  const [countdown, setCountdown] = useState<number | null>(null);
  const [calibrationFailed, setCalibrationFailed] = useState(false);

  useEffect(() => {
    triggerNativeReset();
  }, [triggerNativeReset]);

  // Timeout guard if face/eyes fail to stabilize
  useEffect(() => {
    if (countdown !== null || calibrationFailed) {
      return;
    }
    const timer = setTimeout(() => {
      setCalibrationFailed(true);
    }, GAME_CONFIG.calibrationTimeoutMs);
    return () => clearTimeout(timer);
  }, [countdown, calibrationFailed]);

  // Start 3-second countdown once face & both eyes stabilize
  useEffect(() => {
    if (
      !calibrationFailed &&
      countdown === null &&
      calibrationReady &&
      faceStatus === 'faceDetected' &&
      !cameraError
    ) {
      setCountdown(GAME_CONFIG.calibrationCountdownSeconds);
    }
  }, [
    calibrationFailed,
    calibrationReady,
    cameraError,
    countdown,
    faceStatus,
  ]);

  // Countdown ticker; reset if face is lost before launch
  useEffect(() => {
    if (countdown === null) {
      return;
    }
    if (faceStatus !== 'faceDetected' || cameraError) {
      setCountdown(null);
      return;
    }
    if (countdown <= 0) {
      startGame();
      navigation.replace('Game');
      return;
    }

    triggerCountdownFeedback({ soundEnabled, hapticsEnabled });
    const id = setTimeout(() => {
      setCountdown((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);

    return () => clearTimeout(id);
  }, [
    cameraError,
    countdown,
    faceStatus,
    hapticsEnabled,
    navigation,
    soundEnabled,
    startGame,
  ]);

  const handleRetry = () => {
    setCalibrationFailed(false);
    setCountdown(null);
    triggerNativeReset();
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Eye Calibration</Text>
        <Text style={styles.subtitle}>
          Keep both eyes open naturally to establish your baseline.
        </Text>
      </View>

      <View style={styles.previewWrapper}>
        <BlinkCamera
          cameraFacing={cameraFacing}
          isActive={isFocused}
          countingEnabled={false}
          resetSignal={nativeResetSignal}
          onFaceStatusChange={onNativeFaceStatusChange}
          onCameraError={onNativeCameraError}
        />
        <FaceGuide status={faceStatus} />

        <View style={styles.topOverlay}>
          <StatusIndicator status={faceStatus} message={faceStatusMessage} />
        </View>

        {countdown !== null && countdown > 0 ? (
          <View style={styles.countdownOverlay}>
            <Text style={styles.countdownLabel}>STARTING IN</Text>
            <Text style={styles.countdownNumber}>{countdown}</Text>
          </View>
        ) : null}

        {calibrationFailed ? (
          <View style={styles.failureOverlay}>
            <Text style={styles.failureTitle}>Calibration Timed Out</Text>
            <Text style={styles.failureBody}>
              Ensure your face is centered, well-lit, and both eyes are clearly visible.
            </Text>
            <GameButton title="Retry Calibration" onPress={handleRetry} />
          </View>
        ) : null}
      </View>

      <View style={styles.metricsCard}>
        <View style={styles.progressRow}>
          <Text style={styles.metricLabel}>Baseline Stability</Text>
          <Text style={styles.metricValue}>
            {Math.round(calibrationProgress * 100)}%
          </Text>
        </View>
        <View style={styles.progressBarTrack}>
          <View
            style={[
              styles.progressBarFill,
              { width: `${Math.round(calibrationProgress * 100)}%` },
            ]}
          />
        </View>
        <View style={styles.eyeProbRow}>
          <Text style={styles.eyeProbText}>
            Left Eye: {formatEyeProbability(leftEyeProb)}
          </Text>
          <Text style={styles.eyeProbText}>
            Right Eye: {formatEyeProbability(rightEyeProb)}
          </Text>
        </View>
      </View>

      <View style={styles.actions}>
        <GameButton
          title="Back to Setup"
          variant="outline"
          onPress={() => navigation.replace('CameraSetup')}
          style={styles.flexBtn}
        />
        <GameButton
          title="Retry"
          variant="secondary"
          onPress={handleRetry}
          style={styles.flexBtn}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: appColors.background,
    padding: 16,
    gap: 12,
  },
  header: {
    gap: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: appColors.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: appColors.textSecondary,
  },
  previewWrapper: {
    flex: 1,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: appColors.surface,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
  },
  topOverlay: {
    position: 'absolute',
    top: 14,
    left: 12,
    right: 12,
  },
  countdownOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(9, 13, 22, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownLabel: {
    color: appColors.primary,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 2.4,
  },
  countdownNumber: {
    color: appColors.textPrimary,
    fontSize: 92,
    fontWeight: '900',
    marginTop: 4,
  },
  failureOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: appColors.overlayDark,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  failureTitle: {
    color: appColors.warning,
    fontSize: 20,
    fontWeight: '800',
  },
  failureBody: {
    color: appColors.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  metricsCard: {
    backgroundColor: appColors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    gap: 8,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metricLabel: {
    color: appColors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  metricValue: {
    color: appColors.primary,
    fontSize: 13,
    fontWeight: '800',
  },
  progressBarTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: appColors.surfaceElevated,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: appColors.primary,
  },
  eyeProbRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  eyeProbText: {
    color: appColors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  flexBtn: {
    flex: 1,
  },
});
