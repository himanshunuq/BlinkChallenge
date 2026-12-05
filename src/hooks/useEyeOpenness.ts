import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import {
  checkCameraPermission,
  requestCameraPermission,
} from '../services/cameraPermission';
import type {
  CameraErrorPayload,
  EyeCalibrationStage,
  EyeMeasurementPayload,
  EyeOpennessResultSummary,
  FaceStatusPayload,
  FaceStatusType,
  MeasurementQuality,
  PermissionStatus,
} from '../types';

export interface EyeOpennessState {
  permissionStatus: PermissionStatus;
  isCheckingPermission: boolean;
  isAppActive: boolean;
  faceStatus: FaceStatusType;
  faceMessage: string;
  leftOpenness: number | null;
  rightOpenness: number | null;
  symmetryDifference: number | null;
  leftEar: number | null;
  rightEar: number | null;
  leftProbability: number | null;
  rightProbability: number | null;
  isStable: boolean;
  quality: MeasurementQuality;
  calibrationStage: EyeCalibrationStage;
  calibrationProgress: number;
  calibrationSignal: number;
  errorMessage: string | null;
  completedSummary: EyeOpennessResultSummary | null;
}

export function useEyeOpenness(isFocused: boolean) {
  const [state, setState] = useState<EyeOpennessState>({
    permissionStatus: 'unknown',
    isCheckingPermission: true,
    isAppActive: AppState.currentState === 'active',
    faceStatus: 'searching',
    faceMessage: 'Searching for face...',
    leftOpenness: null,
    rightOpenness: null,
    symmetryDifference: null,
    leftEar: null,
    rightEar: null,
    leftProbability: null,
    rightProbability: null,
    isStable: false,
    quality: 'fair',
    calibrationStage: 'idle',
    calibrationProgress: 0,
    calibrationSignal: 0,
    errorMessage: null,
    completedSummary: null,
  });

  const ensurePermission = useCallback(async () => {
    setState((s) => ({ ...s, isCheckingPermission: true }));
    const current = await checkCameraPermission();
    if (current === 'granted') {
      setState((s) => ({
        ...s,
        permissionStatus: 'granted',
        isCheckingPermission: false,
      }));
      return;
    }
    const requested = await requestCameraPermission();
    setState((s) => ({
      ...s,
      permissionStatus: requested,
      isCheckingPermission: false,
    }));
  }, []);

  useEffect(() => {
    ensurePermission();
  }, [ensurePermission]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', async (next) => {
      const active = next === 'active';
      setState((s) => ({ ...s, isAppActive: active }));
      if (active && isFocused) {
        const status = await checkCameraPermission();
        setState((s) => ({ ...s, permissionStatus: status }));
      }
    });
    return () => sub.remove();
  }, [isFocused]);

  const startCalibration = useCallback(() => {
    setState((s) => ({
      ...s,
      calibrationSignal: s.calibrationSignal + 1,
      calibrationStage: 'face_position',
      calibrationProgress: 0,
      completedSummary: null,
      errorMessage: null,
    }));
  }, []);

  const resetCalibration = useCallback(() => {
    setState((s) => ({
      ...s,
      calibrationSignal: 0,
      calibrationStage: 'idle',
      calibrationProgress: 0,
      completedSummary: null,
      errorMessage: null,
    }));
  }, []);

  const handleFaceStatusChange = useCallback((event: FaceStatusPayload) => {
    setState((s) => ({
      ...s,
      faceStatus: event.type,
      faceMessage: event.message,
      errorMessage: null,
    }));
  }, []);

  const handleCameraError = useCallback((event: CameraErrorPayload) => {
    setState((s) => ({
      ...s,
      errorMessage: event.message,
      calibrationStage:
        s.calibrationStage !== 'idle' && s.calibrationStage !== 'completed'
          ? 'failed'
          : s.calibrationStage,
    }));
  }, []);

  const handleEyeMeasurement = useCallback((event: EyeMeasurementPayload) => {
    if (event.type === 'eyeMeasurementError') {
      setState((s) => ({
        ...s,
        errorMessage: event.message || 'Measurement interrupted.',
        calibrationStage: event.calibrationStage,
        calibrationProgress: event.calibrationProgress,
        quality: event.quality,
      }));
      return;
    }

    if (event.type === 'eyeMeasurementUnavailable') {
      setState((s) => ({
        ...s,
        leftOpenness: null,
        rightOpenness: null,
        symmetryDifference: null,
        isStable: false,
        quality: 'poor',
        calibrationStage: event.calibrationStage,
        calibrationProgress: event.calibrationProgress,
      }));
      return;
    }

    if (event.type === 'eyeMeasurementQualityChanged') {
      setState((s) => ({
        ...s,
        quality: event.quality,
        calibrationStage: event.calibrationStage,
        calibrationProgress: event.calibrationProgress,
      }));
      return;
    }

    if (event.type === 'eyeCalibrationCompleted') {
      const summary: EyeOpennessResultSummary = {
        leftOpenness: event.maxLeft >= 0 ? event.maxLeft : event.leftOpenness,
        rightOpenness:
          event.maxRight >= 0 ? event.maxRight : event.rightOpenness,
        naturalBaseline: event.naturalBaseline,
        comfortableMax: event.comfortableMax,
        symmetryDifference: event.symmetryDifference,
        quality: event.quality,
        leftEar: event.leftEar,
        rightEar: event.rightEar,
        date: new Date().toISOString(),
      };
      setState((s) => ({
        ...s,
        calibrationStage: 'completed',
        calibrationProgress: 1,
        completedSummary: summary,
        quality: event.quality,
        errorMessage: null,
      }));
      return;
    }

    setState((s) => ({
      ...s,
      leftOpenness: event.leftOpenness >= 0 ? event.leftOpenness : null,
      rightOpenness: event.rightOpenness >= 0 ? event.rightOpenness : null,
      symmetryDifference:
        event.leftOpenness >= 0 && event.rightOpenness >= 0
          ? event.symmetryDifference
          : null,
      leftEar: event.leftEar >= 0 ? event.leftEar : null,
      rightEar: event.rightEar >= 0 ? event.rightEar : null,
      leftProbability: event.leftProbability >= 0 ? event.leftProbability : null,
      rightProbability:
        event.rightProbability >= 0 ? event.rightProbability : null,
      isStable: event.isStable,
      quality: event.quality,
      calibrationStage: event.calibrationStage,
      calibrationProgress: event.calibrationProgress,
      errorMessage: null,
    }));
  }, []);

  return {
    ...state,
    ensurePermission,
    startCalibration,
    resetCalibration,
    handleFaceStatusChange,
    handleCameraError,
    handleEyeMeasurement,
  };
}
