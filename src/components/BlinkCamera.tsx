import React, { useCallback } from 'react';
import {
  type NativeSyntheticEvent,
  StyleSheet,
  type ViewStyle,
} from 'react-native';
import BlinkCameraNativeComponent, {
  type BlinkDetectedEvent,
  type CameraErrorEvent,
  type EyeMeasurementEvent,
  type FaceStatusChangeEvent,
} from '../specs/BlinkCameraNativeComponent';
import {
  parseBlinkDetectedEvent,
  parseCameraErrorEvent,
  parseEyeMeasurementEvent,
  parseFaceStatusEvent,
} from '../features/blink/blinkEvents';
import type {
  AnalysisMode,
  BlinkEventPayload,
  CameraErrorPayload,
  CameraFacing,
  EyeMeasurementPayload,
  FaceStatusPayload,
} from '../types';

export interface BlinkCameraProps {
  cameraFacing: CameraFacing;
  isActive: boolean;
  countingEnabled?: boolean;
  resetSignal?: number;
  analysisMode?: AnalysisMode;
  eyeCalibrationSignal?: number;
  style?: ViewStyle;
  onBlinkDetected?: (event: BlinkEventPayload) => void;
  onFaceStatusChange?: (event: FaceStatusPayload) => void;
  onCameraError?: (event: CameraErrorPayload) => void;
  onEyeMeasurement?: (event: EyeMeasurementPayload) => void;
}

export const BlinkCamera: React.FC<BlinkCameraProps> = React.memo(
  ({
    cameraFacing,
    isActive,
    countingEnabled = true,
    resetSignal = 0,
    analysisMode = 'blink',
    eyeCalibrationSignal = 0,
    style,
    onBlinkDetected,
    onFaceStatusChange,
    onCameraError,
    onEyeMeasurement,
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

    return (
      <BlinkCameraNativeComponent
        style={[styles.camera, style]}
        cameraFacing={cameraFacing}
        isActive={isActive}
        countingEnabled={countingEnabled}
        resetSignal={resetSignal}
        analysisMode={analysisMode}
        eyeCalibrationSignal={eyeCalibrationSignal}
        onBlinkDetected={handleBlink}
        onFaceStatusChange={handleFaceStatus}
        onCameraError={handleCameraError}
        onEyeMeasurement={handleEyeMeasurement}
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
