import React, { useCallback } from 'react';
import {
  type NativeSyntheticEvent,
  StyleSheet,
  type ViewStyle,
} from 'react-native';
import BlinkCameraNativeComponent, {
  type BlinkDetectedEvent,
  type CameraErrorEvent,
  type EyeGazeEvent,
  type EyeMeasurementEvent,
  type EyeShapeCapturedEvent,
  type FaceStatusChangeEvent,
} from '../specs/BlinkCameraNativeComponent';
import {
  parseBlinkDetectedEvent,
  parseCameraErrorEvent,
  parseEyeGazeEvent,
  parseEyeMeasurementEvent,
  parseEyeShapeCapturedEvent,
  parseFaceStatusEvent,
} from '../features/blink/blinkEvents';
import type {
  AnalysisMode,
  BlinkEventPayload,
  CameraErrorPayload,
  CameraFacing,
  EyeGazePayload,
  EyeMeasurementPayload,
  EyeShapeCapturedPayload,
  FaceStatusPayload,
} from '../types';

export interface BlinkCameraProps {
  cameraFacing: CameraFacing;
  isActive: boolean;
  countingEnabled?: boolean;
  resetSignal?: number;
  analysisMode?: AnalysisMode;
  eyeCalibrationSignal?: number;
  captureSignal?: number;
  gazeCalibrationSignal?: number;
  gazeTrackingActive?: boolean;
  style?: ViewStyle;
  onBlinkDetected?: (event: BlinkEventPayload) => void;
  onFaceStatusChange?: (event: FaceStatusPayload) => void;
  onCameraError?: (event: CameraErrorPayload) => void;
  onEyeMeasurement?: (event: EyeMeasurementPayload) => void;
  onEyeShapeCaptured?: (event: EyeShapeCapturedPayload) => void;
  onEyeGaze?: (event: EyeGazePayload) => void;
}

export const BlinkCamera: React.FC<BlinkCameraProps> = React.memo(
  ({
    cameraFacing,
    isActive,
    countingEnabled = true,
    resetSignal = 0,
    analysisMode = 'blink',
    eyeCalibrationSignal = 0,
    captureSignal = 0,
    gazeCalibrationSignal = 0,
    gazeTrackingActive = false,
    style,
    onBlinkDetected,
    onFaceStatusChange,
    onCameraError,
    onEyeMeasurement,
    onEyeShapeCaptured,
    onEyeGaze,
  }) => {
    const handleBlink = useCallback(
      (event: NativeSyntheticEvent<BlinkDetectedEvent>) => {
        onBlinkDetected?.(parseBlinkDetectedEvent(event));
      },
      [onBlinkDetected],
    );

    const handleFaceStatus = useCallback(
      (event: NativeSyntheticEvent<FaceStatusChangeEvent>) => {
        onFaceStatusChange?.(parseFaceStatusEvent(event));
      },
      [onFaceStatusChange],
    );

    const handleCameraError = useCallback(
      (event: NativeSyntheticEvent<CameraErrorEvent>) => {
        onCameraError?.(parseCameraErrorEvent(event));
      },
      [onCameraError],
    );

    const handleEyeMeasurement = useCallback(
      (event: NativeSyntheticEvent<EyeMeasurementEvent>) => {
        onEyeMeasurement?.(parseEyeMeasurementEvent(event));
      },
      [onEyeMeasurement],
    );

    const handleEyeShapeCaptured = useCallback(
      (event: NativeSyntheticEvent<EyeShapeCapturedEvent>) => {
        onEyeShapeCaptured?.(parseEyeShapeCapturedEvent(event));
      },
      [onEyeShapeCaptured],
    );

    const handleEyeGaze = useCallback(
      (event: NativeSyntheticEvent<EyeGazeEvent>) => {
        onEyeGaze?.(parseEyeGazeEvent(event));
      },
      [onEyeGaze],
    );

    return (
      <BlinkCameraNativeComponent
        style={[styles.camera, style]}
        cameraFacing={cameraFacing}
        isActive={isActive}
        countingEnabled={countingEnabled}
        resetSignal={resetSignal}
        analysisMode={analysisMode}
        eyeCalibrationSignal={eyeCalibrationSignal}
        captureSignal={captureSignal}
        gazeCalibrationSignal={gazeCalibrationSignal}
        gazeTrackingActive={gazeTrackingActive}
        onBlinkDetected={handleBlink}
        onFaceStatusChange={handleFaceStatus}
        onCameraError={handleCameraError}
        onEyeMeasurement={handleEyeMeasurement}
        onEyeShapeCaptured={handleEyeShapeCaptured}
        onEyeGaze={handleEyeGaze}
      />
    );
  },
);

const styles = StyleSheet.create({
  camera: {
    flex: 1,
    backgroundColor: '#000000',
  },
});
