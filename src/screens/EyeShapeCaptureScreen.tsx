import { useIsFocused } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Image,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlinkCamera } from '../components/BlinkCamera';
import { FaceGuide } from '../components/FaceGuide';
import { GameButton } from '../components/GameButton';
import { StatusIndicator } from '../components/StatusIndicator';
import { appColors } from '../constants/appColors';
import {
  checkCameraPermission,
  openAppSettings,
  requestCameraPermission,
} from '../services/cameraPermission';
import {
  analyzeEyeShapeImage,
  deleteEyeShapeImage,
} from '../services/eyeShapeService';
import {
  triggerCountdownFeedback,
  triggerGameCompleteFeedback,
} from '../services/feedbackService';
import { useSettingsStore } from '../store/settingsStore';
import type {
  CameraErrorPayload,
  EyeShapeCapturedPayload,
  FaceStatusPayload,
  FaceStatusType,
  PermissionStatus,
  RootStackParamList,
} from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'EyeShapeCapture'>;

export const EyeShapeCaptureScreen: React.FC<Props> = ({ navigation }) => {
  const isFocused = useIsFocused();
  const [permissionStatus, setPermissionStatus] =
    useState<PermissionStatus>('unknown');
  const [isCheckingPermission, setIsCheckingPermission] = useState(true);
  const [isAppActive, setIsAppActive] = useState(
    AppState.currentState === 'active',
  );
  const [faceStatus, setFaceStatus] = useState<FaceStatusType>('searching');
  const [faceMessage, setFaceMessage] = useState('Searching for face...');
  const [captureSignal, setCaptureSignal] = useState(0);
  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const tempUriRef = useRef<string | null>(null);
  const handedOffRef = useRef(false);
  const soundEnabled = useSettingsStore((s) => s.soundEnabled);
  const hapticsEnabled = useSettingsStore((s) => s.hapticsEnabled);

  const ensurePermission = useCallback(async () => {
    setIsCheckingPermission(true);
    const current = await checkCameraPermission();
    if (current === 'granted') {
      setPermissionStatus('granted');
      setIsCheckingPermission(false);
      return;
    }
    const req = await requestCameraPermission();
    setPermissionStatus(req);
    setIsCheckingPermission(false);
  }, []);

  useEffect(() => {
    ensurePermission();
  }, [ensurePermission]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', async (next) => {
      const active = next === 'active';
      setIsAppActive(active);
      if (active && isFocused) {
        const status = await checkCameraPermission();
        setPermissionStatus(status);
      }
    });
    return () => sub.remove();
  }, [isFocused]);

  // Clean up un-saved temp image if user exits without navigating to Result
  useEffect(() => {
    return () => {
      if (tempUriRef.current && !handedOffRef.current) {
        deleteEyeShapeImage(tempUriRef.current).catch(() => {});
      }
    };
  }, []);

  const handleFaceStatus = useCallback((event: FaceStatusPayload) => {
    setFaceStatus(event.type);
    setFaceMessage(event.message);
  }, []);

  const handleCameraError = useCallback((event: CameraErrorPayload) => {
    setIsCapturing(false);
    setErrorMessage(event.message);
  }, []);

  const handleCaptured = useCallback(
    (event: EyeShapeCapturedPayload) => {
      setIsCapturing(false);
      if (event.uri) {
        triggerCountdownFeedback({ soundEnabled, hapticsEnabled });
        tempUriRef.current = event.uri;
        setCapturedUri(event.uri);
        setErrorMessage(null);
      } else {
        setErrorMessage('Capture failed. Please try again.');
      }
    },
    [hapticsEnabled, soundEnabled],
  );

  const handleRetake = async () => {
    if (tempUriRef.current) {
      await deleteEyeShapeImage(tempUriRef.current).catch(() => {});
      tempUriRef.current = null;
    }
    setCapturedUri(null);
    setErrorMessage(null);
  };

  const handleAnalyze = async () => {
    if (!capturedUri) return;
    setIsAnalyzing(true);
    setErrorMessage(null);
    try {
      const result = await analyzeEyeShapeImage(capturedUri);
      triggerGameCompleteFeedback({ soundEnabled, hapticsEnabled });
      handedOffRef.current = true;
      navigation.replace('EyeShapeResult', {
        result,
        tempImageUri: capturedUri,
      });
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to analyze captured image.',
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const hasPermission = permissionStatus === 'granted';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.title}>AI Eye Shape Analyzer</Text>
        <GameButton
          title="Back"
          variant="outline"
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
        />
      </View>

      <View style={styles.previewWrapper}>
        {capturedUri ? (
          <View style={styles.previewImageContainer}>
            <Image
              source={{ uri: capturedUri }}
              style={styles.previewImage}
              resizeMode="cover"
            />
            {isAnalyzing ? (
              <View style={styles.analyzingOverlay}>
                <ActivityIndicator size="large" color={appColors.primary} />
                <Text style={styles.analyzingText}>
                  Analyzing eye contours on-device...
                </Text>
              </View>
            ) : null}
          </View>
        ) : hasPermission ? (
          <>
            <BlinkCamera
              cameraFacing="front"
              isActive={isFocused && isAppActive && hasPermission}
              countingEnabled={false}
              analysisMode="eyeShape"
              captureSignal={captureSignal}
              onFaceStatusChange={handleFaceStatus}
              onCameraError={handleCameraError}
              onEyeShapeCaptured={handleCaptured}
            />
            <FaceGuide status={faceStatus} />
            <View style={styles.statusOverlay}>
              <StatusIndicator status={faceStatus} message={faceMessage} />
            </View>
          </>
        ) : (
          <View style={styles.permissionCard}>
            <Text style={styles.permissionTitle}>
              {isCheckingPermission
                ? 'Checking Camera Permission...'
                : 'Front Camera Access Required'}
            </Text>
            <Text style={styles.permissionBody}>
              Photos are processed strictly on-device and deleted automatically unless you choose to save them.
            </Text>
            {!isCheckingPermission &&
              (permissionStatus === 'permanently_denied' ? (
                <GameButton title="Open App Settings" onPress={openAppSettings} />
              ) : (
                <GameButton
                  title="Grant Camera Access"
                  onPress={ensurePermission}
                />
              ))}
          </View>
        )}
      </View>

      <View style={styles.guideCard}>
        <Text style={styles.guideTitle}>Capture Instructions</Text>
        <Text style={styles.guideText}>
          Face the front camera straight-on in even lighting with a neutral expression and both eyes naturally open. Remove heavy glasses glare if possible.
        </Text>
      </View>

      {errorMessage ? (
        <Text style={styles.errorText}>{errorMessage}</Text>
      ) : null}

      <View style={styles.actions}>
        {capturedUri ? (
          <>
            <GameButton
              title="Retake"
              variant="outline"
              disabled={isAnalyzing}
              onPress={handleRetake}
              style={styles.flexBtn}
            />
            <GameButton
              title="Analyze Eye Shape"
              loading={isAnalyzing}
              onPress={handleAnalyze}
              style={styles.flexBtnWide}
            />
          </>
        ) : (
          <GameButton
            title="Capture Photo"
            disabled={!hasPermission || faceStatus !== 'faceDetected'}
            loading={isCapturing}
            onPress={() => {
              setIsCapturing(true);
              setErrorMessage(null);
              setCaptureSignal((s) => s + 1);
            }}
            style={styles.flexBtnWide}
          />
        )}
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
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    color: appColors.textPrimary,
  },
  backBtn: {
    minHeight: 38,
    paddingVertical: 6,
    paddingHorizontal: 14,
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
  previewImageContainer: {
    flex: 1,
    position: 'relative',
  },
  previewImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  analyzingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: appColors.overlayDark,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  analyzingText: {
    color: appColors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  statusOverlay: {
    position: 'absolute',
    top: 14,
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
    lineHeight: 19,
  },
  guideCard: {
    backgroundColor: appColors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    gap: 4,
  },
  guideTitle: {
    color: appColors.primary,
    fontSize: 13,
    fontWeight: '800',
  },
  guideText: {
    color: appColors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  errorText: {
    color: appColors.danger,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  flexBtn: {
    flex: 1,
  },
  flexBtnWide: {
    flex: 2,
  },
});
