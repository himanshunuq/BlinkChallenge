import { useIsFocused } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlinkCamera } from '../components/BlinkCamera';
import { EyeMeasurementCard } from '../components/EyeMeasurementCard';
import { EyeSymmetryIndicator } from '../components/EyeSymmetryIndicator';
import { FaceGuide } from '../components/FaceGuide';
import { GameButton } from '../components/GameButton';
import { StatusIndicator } from '../components/StatusIndicator';
import { appColors } from '../constants/appColors';
import { useEyeOpenness } from '../hooks/useEyeOpenness';
import { openAppSettings } from '../services/cameraPermission';
import type { EyeCalibrationStage, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'EyeOpenness'>;

function getCalibrationPrompt(stage: EyeCalibrationStage): {
  title: string;
  body: string;
} {
  switch (stage) {
    case 'face_position':
      return {
        title: 'Step 1: Face Position',
        body: 'Center your face in good lighting and look directly at the front camera.',
      };
    case 'natural_baseline':
      return {
        title: 'Step 2: Natural Eye Position',
        body: 'Look naturally at the camera without intentionally widening or squinting.',
      };
    case 'comfortable_max':
      return {
        title: 'Step 3: Comfortable Maximum',
        body: 'Open both eyes comfortably wide without straining or forcing your eyelids.',
      };
    case 'failed':
      return {
        title: 'Calibration Incomplete',
        body: 'Tracking was unstable or insufficient. Please repeat the guided test.',
      };
    case 'completed':
      return {
        title: 'Calibration Complete',
        body: 'Preparing your Eye Openness & Symmetry summary...',
      };
    case 'idle':
    default:
      return {
        title: 'Live Eye Openness Monitor',
        body: 'View real-time estimates or start the 3-step guided calibration.',
      };
  }
}

export const EyeOpennessScreen: React.FC<Props> = ({ navigation }) => {
  const isFocused = useIsFocused();
  const eye = useEyeOpenness(isFocused);

  useEffect(() => {
    if (eye.calibrationStage === 'completed' && eye.completedSummary) {
      navigation.replace('EyeOpennessResult', {
        summary: eye.completedSummary,
      });
    }
  }, [eye.calibrationStage, eye.completedSummary, navigation]);

  const hasPermission = eye.permissionStatus === 'granted';
  const prompt = getCalibrationPrompt(eye.calibrationStage);
  const isCalibrating =
    eye.calibrationStage === 'face_position' ||
    eye.calibrationStage === 'natural_baseline' ||
    eye.calibrationStage === 'comfortable_max';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.title}>Eye Openness Test</Text>
        <GameButton
          title="Back"
          variant="outline"
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.previewWrapper}>
          {hasPermission ? (
            <>
              <BlinkCamera
                cameraFacing="front"
                isActive={isFocused && eye.isAppActive && hasPermission}
                countingEnabled={false}
                analysisMode="eyeOpenness"
                eyeCalibrationSignal={eye.calibrationSignal}
                onFaceStatusChange={eye.handleFaceStatusChange}
                onCameraError={eye.handleCameraError}
                onEyeMeasurement={eye.handleEyeMeasurement}
              />
              <FaceGuide status={eye.faceStatus} compact />
              <View style={styles.statusOverlay}>
                <StatusIndicator
                  status={eye.faceStatus}
                  message={eye.faceMessage}
                />
              </View>
              {eye.errorMessage ? (
                <View style={styles.errorBanner}>
                  <Text style={styles.errorText}>{eye.errorMessage}</Text>
                </View>
              ) : null}
            </>
          ) : (
            <View style={styles.permissionCard}>
              <Text style={styles.permissionTitle}>
                {eye.isCheckingPermission
                  ? 'Checking Camera Permission...'
                  : 'Front Camera Access Required'}
              </Text>
              <Text style={styles.permissionBody}>
                Eye Openness Test processes front camera frames locally on-device. No images or videos are saved or uploaded.
              </Text>
              {!eye.isCheckingPermission &&
                (eye.permissionStatus === 'permanently_denied' ? (
                  <GameButton
                    title="Open App Settings"
                    onPress={openAppSettings}
                  />
                ) : (
                  <GameButton
                    title="Grant Camera Access"
                    onPress={eye.ensurePermission}
                  />
                ))}
            </View>
          )}
        </View>

        <View style={styles.guidanceCard}>
          <View style={styles.guidanceHeader}>
            <Text style={styles.guidanceTitle}>{prompt.title}</Text>
            {isCalibrating ? (
              <Text style={styles.progressText}>
                {Math.round(eye.calibrationProgress * 100)}%
              </Text>
            ) : null}
          </View>
          <Text style={styles.guidanceBody}>{prompt.body}</Text>
          {isCalibrating ? (
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${Math.round(eye.calibrationProgress * 100)}%` },
                ]}
              />
            </View>
          ) : null}
        </View>

        <EyeMeasurementCard
          leftOpenness={eye.leftOpenness}
          rightOpenness={eye.rightOpenness}
          leftEar={eye.leftEar}
          rightEar={eye.rightEar}
        />

        <EyeSymmetryIndicator
          difference={eye.symmetryDifference}
          isStable={eye.isStable}
          quality={eye.quality}
        />

        <View style={styles.actions}>
          {isCalibrating ? (
            <GameButton
              title="Cancel Calibration"
              variant="outline"
              onPress={eye.resetCalibration}
              style={styles.flexBtn}
            />
          ) : (
            <GameButton
              title={
                eye.calibrationStage === 'failed'
                  ? 'Repeat Guided Calibration'
                  : 'Start Guided Calibration'
              }
              disabled={!hasPermission}
              onPress={eye.startCalibration}
              style={styles.flexBtn}
            />
          )}
        </View>

        <Text style={styles.disclaimer}>
          Camera-based wellness & self-observation estimate only, not a clinical or medical diagnosis.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: appColors.background,
    paddingHorizontal: 14,
    paddingTop: 10,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  title: {
    fontSize: 21,
    fontWeight: '900',
    color: appColors.textPrimary,
  },
  backBtn: {
    minHeight: 38,
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  scrollContent: {
    gap: 12,
    paddingBottom: 24,
  },
  previewWrapper: {
    height: 270,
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
    left: 10,
    right: 10,
  },
  errorBanner: {
    position: 'absolute',
    bottom: 10,
    left: 12,
    right: 12,
    backgroundColor: appColors.overlayDark,
    borderRadius: 10,
    padding: 8,
    borderWidth: 1,
    borderColor: appColors.danger,
  },
  errorText: {
    color: appColors.danger,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  permissionCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 12,
  },
  permissionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: appColors.textPrimary,
    textAlign: 'center',
  },
  permissionBody: {
    fontSize: 13,
    color: appColors.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  guidanceCard: {
    backgroundColor: appColors.surfaceElevated,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    gap: 6,
  },
  guidanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  guidanceTitle: {
    color: appColors.primary,
    fontSize: 13,
    fontWeight: '800',
  },
  progressText: {
    color: appColors.textPrimary,
    fontSize: 12,
    fontWeight: '800',
  },
  guidanceBody: {
    color: appColors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: appColors.background,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: appColors.primary,
  },
  actions: {
    flexDirection: 'row',
  },
  flexBtn: {
    flex: 1,
  },
  disclaimer: {
    fontSize: 11,
    color: appColors.textMuted,
    textAlign: 'center',
  },
});
