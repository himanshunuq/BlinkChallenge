import { useIsFocused } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlinkCamera } from '../components/BlinkCamera';
import { CameraSelector } from '../components/CameraSelector';
import { FaceGuide } from '../components/FaceGuide';
import { GameButton } from '../components/GameButton';
import { StatusIndicator } from '../components/StatusIndicator';
import { appColors } from '../constants/appColors';
import {
  checkCameraPermission,
  openAppSettings,
  requestCameraPermission,
} from '../services/cameraPermission';
import { useGameStore } from '../store/gameStore';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'CameraSetup'>;

export const CameraSetupScreen: React.FC<Props> = ({ navigation }) => {
  const isFocused = useIsFocused();
  const [isCheckingPermission, setIsCheckingPermission] = useState(true);

  const cameraFacing = useGameStore((s) => s.cameraFacing);
  const selectedDuration = useGameStore((s) => s.selectedDuration);
  const permissionStatus = useGameStore((s) => s.permissionStatus);
  const faceStatus = useGameStore((s) => s.faceStatus);
  const faceStatusMessage = useGameStore((s) => s.faceStatusMessage);
  const cameraError = useGameStore((s) => s.cameraError);
  const setCameraFacing = useGameStore((s) => s.setCameraFacing);
  const setPermissionStatus = useGameStore((s) => s.setPermissionStatus);
  const onNativeFaceStatusChange = useGameStore(
    (s) => s.onNativeFaceStatusChange,
  );
  const onNativeCameraError = useGameStore((s) => s.onNativeCameraError);
  const clearCameraError = useGameStore((s) => s.clearCameraError);

  const ensurePermission = useCallback(async () => {
    setIsCheckingPermission(true);
    const current = await checkCameraPermission();
    if (current === 'granted') {
      setPermissionStatus('granted');
      setIsCheckingPermission(false);
      return;
    }
    const requested = await requestCameraPermission();
    setPermissionStatus(requested);
    setIsCheckingPermission(false);
  }, [setPermissionStatus]);

  useEffect(() => {
    ensurePermission();
  }, [ensurePermission]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', async (next) => {
      if (next === 'active' && isFocused) {
        const status = await checkCameraPermission();
        setPermissionStatus(status);
      }
    });
    return () => subscription.remove();
  }, [isFocused, setPermissionStatus]);

  const hasPermission = permissionStatus === 'granted';
  const isReadyToCalibrate =
    hasPermission && faceStatus === 'faceDetected' && !cameraError;

  const displayMessage =
    faceStatus === 'faceDetected'
      ? 'Face detected. Ready to play.'
      : faceStatusMessage;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.title}>Camera Setup</Text>
        <Text style={styles.durationPill}>{selectedDuration}s Challenge</Text>
      </View>

      <View style={styles.previewWrapper}>
        {hasPermission ? (
          <>
            <BlinkCamera
              cameraFacing={cameraFacing}
              isActive={isFocused && hasPermission}
              countingEnabled={false}
              onFaceStatusChange={onNativeFaceStatusChange}
              onCameraError={onNativeCameraError}
            />
            <FaceGuide status={faceStatus} />
            <View style={styles.statusOverlay}>
              <StatusIndicator status={faceStatus} message={displayMessage} />
            </View>
            {cameraFacing === 'back' ? (
              <View style={styles.backCameraBanner}>
                <Text style={styles.backCameraBannerText}>
                  Back Camera Selected: Position your face in front of the rear camera.
                </Text>
              </View>
            ) : null}
            {cameraError ? (
              <View style={styles.errorOverlay}>
                <Text style={styles.errorTitle}>Camera Unavailable</Text>
                <Text style={styles.errorBody}>{cameraError.message}</Text>
                <GameButton
                  title="Retry Camera"
                  variant="secondary"
                  onPress={() => {
                    clearCameraError();
                    ensurePermission();
                  }}
                />
              </View>
            ) : null}
          </>
        ) : (
          <View style={styles.permissionCard}>
            <Text style={styles.permissionTitle}>
              {isCheckingPermission
                ? 'Checking Camera Permission...'
                : permissionStatus === 'permanently_denied'
                  ? 'Camera Permission Required'
                  : 'Camera Access Needed'}
            </Text>
            <Text style={styles.permissionBody}>
              Blink Challenge uses your camera on-device to track eye blinks in real time. No images or videos are saved or uploaded.
            </Text>
            {!isCheckingPermission && (
              permissionStatus === 'permanently_denied' ? (
                <GameButton
                  title="Open App Settings"
                  onPress={openAppSettings}
                />
              ) : (
                <GameButton
                  title="Grant Camera Access"
                  onPress={ensurePermission}
                />
              )
            )}
          </View>
        )}
      </View>

      <View style={styles.controls}>
        <CameraSelector value={cameraFacing} onChange={setCameraFacing} />

        <View style={styles.buttonRow}>
          <GameButton
            title="Back"
            variant="outline"
            onPress={() => navigation.goBack()}
            style={styles.backBtn}
          />
          <GameButton
            title="Start Calibration"
            disabled={!isReadyToCalibrate}
            onPress={() => navigation.replace('Calibration')}
            style={styles.nextBtn}
          />
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: appColors.background,
    padding: 16,
    gap: 14,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: appColors.textPrimary,
  },
  durationPill: {
    backgroundColor: appColors.secondaryMuted,
    borderColor: appColors.secondary,
    borderWidth: 1,
    color: appColors.textPrimary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    fontSize: 12,
    fontWeight: '700',
  },
  previewWrapper: {
    flex: 1,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: appColors.surface,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    position: 'relative',
  },
  statusOverlay: {
    position: 'absolute',
    top: 16,
    left: 12,
    right: 12,
  },
  backCameraBanner: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    backgroundColor: appColors.overlayGlass,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: appColors.warning,
  },
  backCameraBannerText: {
    color: appColors.textPrimary,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  errorOverlay: {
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
  errorTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: appColors.danger,
  },
  errorBody: {
    fontSize: 14,
    color: appColors.textSecondary,
    textAlign: 'center',
  },
  permissionCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 14,
  },
  permissionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: appColors.textPrimary,
    textAlign: 'center',
  },
  permissionBody: {
    fontSize: 14,
    color: appColors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  controls: {
    gap: 12,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  backBtn: {
    flex: 1,
  },
  nextBtn: {
    flex: 2,
  },
});
