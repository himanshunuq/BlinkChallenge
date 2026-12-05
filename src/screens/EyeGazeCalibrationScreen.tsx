import { useIsFocused } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlinkCamera } from '../components/BlinkCamera';
import { FaceGuide } from '../components/FaceGuide';
import { GameButton } from '../components/GameButton';
import { GazeTrackingOverlay } from '../components/GazeTrackingOverlay';
import { StatusIndicator } from '../components/StatusIndicator';
import { appColors } from '../constants/appColors';
import { useEyeGaze } from '../hooks/useEyeGaze';
import { openAppSettings } from '../services/cameraPermission';
import {
  triggerCountdownFeedback,
  triggerGameCompleteFeedback,
} from '../services/feedbackService';
import { useSettingsStore } from '../store/settingsStore';
import type {
  GazeCalibrationStage,
  GazeDirection,
  RootStackParamList,
} from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'EyeGazeCalibration'>;

function getCalibrationInfo(stage: GazeCalibrationStage): {
  title: string;
  body: string;
  target: GazeDirection | null;
} {
  switch (stage) {
    case 'camera_setup':
      return {
        title: 'Step 1: Camera Setup',
        body: 'Center your face in good lighting and look straight ahead.',
        target: null,
      };
    case 'center':
      return {
        title: 'Step 2: Center Calibration',
        body: 'Keep your head still and look directly at the CENTER target.',
        target: 'CENTER',
      };
    case 'left':
      return {
        title: 'Step 3: Look Left',
        body: 'Without turning your head, move your eyes to look at the LEFT target.',
        target: 'LEFT',
      };
    case 'right':
      return {
        title: 'Step 3: Look Right',
        body: 'Without turning your head, move your eyes to look at the RIGHT target.',
        target: 'RIGHT',
      };
    case 'up':
      return {
        title: 'Step 3: Look Up',
        body: 'Without tilting your head, move your eyes to look at the UP target.',
        target: 'UP',
      };
    case 'down':
      return {
        title: 'Step 3: Look Down',
        body: 'Without tilting your head, move your eyes to look at the DOWN target.',
        target: 'DOWN',
      };
    case 'failed':
      return {
        title: 'Calibration Failed',
        body: 'Directional separation was insufficient or tracking was lost. Please repeat.',
        target: null,
      };
    case 'completed':
      return {
        title: 'Calibration Validated',
        body: 'Opening live Eye Gaze Tracking...',
        target: null,
      };
    case 'idle':
    default:
      return {
        title: 'Gaze Calibration Ready',
        body: 'Keep your head steady and follow each target with your eyes only.',
        target: null,
      };
  }
}

export const EyeGazeCalibrationScreen: React.FC<Props> = ({ navigation }) => {
  const isFocused = useIsFocused();
  const gaze = useEyeGaze(isFocused);
  const soundEnabled = useSettingsStore((s) => s.soundEnabled);
  const hapticsEnabled = useSettingsStore((s) => s.hapticsEnabled);

  useEffect(() => {
    if (
      gaze.calibrationStage === 'center' ||
      gaze.calibrationStage === 'left' ||
      gaze.calibrationStage === 'right' ||
      gaze.calibrationStage === 'up' ||
      gaze.calibrationStage === 'down'
    ) {
      triggerCountdownFeedback({ soundEnabled, hapticsEnabled });
    }
  }, [gaze.calibrationStage, hapticsEnabled, soundEnabled]);

  useEffect(() => {
    if (gaze.calibrationStage === 'completed') {
      triggerGameCompleteFeedback({ soundEnabled, hapticsEnabled });
      navigation.replace('EyeGaze', {
        calibrated: true,
        calibrationQuality: gaze.calibrationQuality,
      });
    }
  }, [
    gaze.calibrationQuality,
    gaze.calibrationStage,
    hapticsEnabled,
    navigation,
    soundEnabled,
  ]);

  const hasPermission = gaze.permissionStatus === 'granted';
  const info = getCalibrationInfo(gaze.calibrationStage);
  const isRunning =
    gaze.calibrationStage !== 'idle' &&
    gaze.calibrationStage !== 'completed' &&
    gaze.calibrationStage !== 'failed';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.title}>Gaze Calibration</Text>
        <GameButton
          title="Back"
          variant="outline"
          onPress={() => navigation.goBack()}
          style={styles.smallBtn}
        />
      </View>

      <View style={styles.previewWrapper}>
        {hasPermission ? (
          <>
            <BlinkCamera
              cameraFacing="front"
              isActive={isFocused && gaze.isAppActive && hasPermission}
              countingEnabled={false}
              analysisMode="eyeGaze"
              gazeCalibrationSignal={gaze.calibrationSignal}
              onFaceStatusChange={gaze.handleFaceStatusChange}
              onCameraError={gaze.handleCameraError}
              onEyeGaze={gaze.handleEyeGaze}
            />
            <FaceGuide status={gaze.faceStatus} />
            <GazeTrackingOverlay
              targetDirection={info.target}
              currentDirection={gaze.direction}
            />
            <View style={styles.statusOverlay}>
              <StatusIndicator
                status={gaze.faceStatus}
                message={gaze.faceMessage}
              />
            </View>
          </>
        ) : (
          <View style={styles.permissionCard}>
            <Text style={styles.permissionTitle}>
              {gaze.isCheckingPermission
                ? 'Checking Camera Permission...'
                : 'Front Camera Access Required'}
            </Text>
            <Text style={styles.permissionBody}>
              Eye Gaze Tracking runs strictly on-device with no video recording or uploads.
            </Text>
            {!gaze.isCheckingPermission &&
              (gaze.permissionStatus === 'permanently_denied' ? (
                <GameButton title="Open App Settings" onPress={openAppSettings} />
              ) : (
                <GameButton
                  title="Grant Camera Access"
                  onPress={gaze.ensurePermission}
                />
              ))}
          </View>
        )}
      </View>

      <View style={styles.infoCard}>
        <View style={styles.infoHeader}>
          <Text style={styles.infoTitle}>{info.title}</Text>
          {isRunning ? (
            <Text style={styles.progressValue}>
              {Math.round(gaze.calibrationProgress * 100)}%
            </Text>
          ) : null}
        </View>
        <Text style={styles.infoBody}>
          {gaze.errorMessage || info.body}
        </Text>
        {isRunning ? (
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.round(gaze.calibrationProgress * 100)}%` },
              ]}
            />
          </View>
        ) : null}
      </View>

      <View style={styles.actions}>
        {isRunning ? (
          <GameButton
            title="Cancel"
            variant="outline"
            onPress={gaze.resetCalibration}
            style={styles.flexBtn}
          />
        ) : (
          <>
            <GameButton
              title={
                gaze.calibrationStage === 'failed'
                  ? 'Repeat Calibration'
                  : 'Start Calibration'
              }
              disabled={!hasPermission}
              onPress={gaze.startCalibration}
              style={styles.flexBtnWide}
            />
            <GameButton
              title="Skip"
              variant="outline"
              disabled={!hasPermission}
              onPress={() =>
                navigation.replace('EyeGaze', {
                  calibrated: false,
                  calibrationQuality: 'FAIR',
                })
              }
              style={styles.flexBtn}
            />
          </>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: appColors.background,
    padding: 14,
    gap: 10,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 21,
    fontWeight: '900',
    color: appColors.textPrimary,
  },
  smallBtn: {
    minHeight: 38,
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  previewWrapper: {
    flex: 1,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: appColors.surface,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    position: 'relative',
  },
  statusOverlay: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
  },
  permissionCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  permissionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: appColors.textPrimary,
    textAlign: 'center',
  },
  permissionBody: {
    fontSize: 13,
    color: appColors.textSecondary,
    textAlign: 'center',
  },
  infoCard: {
    backgroundColor: appColors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    gap: 6,
  },
  infoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: appColors.primary,
  },
  progressValue: {
    fontSize: 13,
    fontWeight: '800',
    color: appColors.textPrimary,
  },
  infoBody: {
    fontSize: 12,
    color: appColors.textSecondary,
    lineHeight: 18,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: appColors.surfaceElevated,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: appColors.primary,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  flexBtn: {
    flex: 1,
  },
  flexBtnWide: {
    flex: 2,
  },
});
