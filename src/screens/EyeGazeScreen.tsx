import { useIsFocused } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlinkCamera } from '../components/BlinkCamera';
import { FaceGuide } from '../components/FaceGuide';
import { GameButton } from '../components/GameButton';
import { GazeDirectionIndicator } from '../components/GazeDirectionIndicator';
import { GazeQualityIndicator } from '../components/GazeQualityIndicator';
import { GazeTrackingOverlay } from '../components/GazeTrackingOverlay';
import { StatusIndicator } from '../components/StatusIndicator';
import { appColors } from '../constants/appColors';
import { useEyeGaze } from '../hooks/useEyeGaze';
import { openAppSettings } from '../services/cameraPermission';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'EyeGaze'>;

export const EyeGazeScreen: React.FC<Props> = ({ navigation, route }) => {
  const isFocused = useIsFocused();
  const calQuality = route.params?.calibrationQuality ?? 'FAIR';
  const gaze = useEyeGaze(isFocused, calQuality);

  const hasPermission = gaze.permissionStatus === 'granted';

  const handleStopAndViewResults = async () => {
    const summary = await gaze.stopTrackingAndSummarize();
    navigation.replace('EyeGazeResult', { summary });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.cameraArea}>
        {hasPermission ? (
          <>
            <BlinkCamera
              cameraFacing="front"
              isActive={isFocused && gaze.isAppActive && hasPermission}
              countingEnabled={false}
              analysisMode="eyeGaze"
              gazeTrackingActive={gaze.isTracking}
              onFaceStatusChange={gaze.handleFaceStatusChange}
              onCameraError={gaze.handleCameraError}
              onEyeGaze={gaze.handleEyeGaze}
            />
            <FaceGuide status={gaze.faceStatus} />
            <GazeTrackingOverlay
              targetDirection={gaze.targetDirection}
              currentDirection={gaze.direction}
            />

            <View style={styles.topOverlay}>
              <View style={styles.topRow}>
                <GameButton
                  title="Calibrate"
                  variant="secondary"
                  onPress={() => navigation.replace('EyeGazeCalibration')}
                  style={styles.smallBtn}
                />
                <GameButton
                  title="Back"
                  variant="outline"
                  onPress={() => navigation.goBack()}
                  style={styles.smallBtn}
                />
              </View>
              <StatusIndicator
                status={gaze.faceStatus}
                message={gaze.faceMessage}
              />
            </View>

            <View style={styles.bottomHud}>
              <GazeDirectionIndicator
                direction={gaze.direction}
                targetDirection={gaze.targetDirection}
              />
              <GazeQualityIndicator
                quality={gaze.quality}
                leftEyeAvailable={gaze.leftEyeAvailable}
                rightEyeAvailable={gaze.rightEyeAvailable}
              />

              {gaze.errorMessage ? (
                <Text style={styles.errorText}>{gaze.errorMessage}</Text>
              ) : null}

              <View style={styles.actions}>
                {gaze.isTracking ? (
                  <GameButton
                    title="Stop & View Summary"
                    variant="danger"
                    onPress={handleStopAndViewResults}
                    style={styles.flexBtn}
                  />
                ) : (
                  <>
                    <GameButton
                      title="Start Tracking"
                      onPress={() => gaze.startTracking(false)}
                      style={styles.flexBtn}
                    />
                    <GameButton
                      title="Guided Target Test"
                      variant="secondary"
                      onPress={() => gaze.startTracking(true)}
                      style={styles.flexBtn}
                    />
                  </>
                )}
              </View>
              <Text style={styles.disclaimer}>
                On-device iris-contour estimate only; not clinical eye tracking.
              </Text>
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
              Eye Gaze Tracking runs locally on-device. No frames or videos are uploaded or stored.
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
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: appColors.background,
  },
  cameraArea: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#000000',
  },
  topOverlay: {
    position: 'absolute',
    top: 12,
    left: 14,
    right: 14,
    gap: 8,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  smallBtn: {
    minHeight: 36,
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  bottomHud: {
    position: 'absolute',
    bottom: 14,
    left: 14,
    right: 14,
    gap: 8,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  flexBtn: {
    flex: 1,
  },
  errorText: {
    color: appColors.danger,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    backgroundColor: appColors.overlayDark,
    padding: 6,
    borderRadius: 8,
  },
  disclaimer: {
    fontSize: 11,
    color: appColors.textSecondary,
    textAlign: 'center',
  },
  permissionCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
    backgroundColor: appColors.background,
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
});
