import React, { useCallback } from 'react';
import {
  type NativeSyntheticEvent,
  StyleSheet,
  type ViewStyle,
} from 'react-native';
import BlinkCameraNativeComponent, {
  type BlinkDetectedEvent,
  type CameraErrorEvent,
  type FaceStatusChangeEvent,
} from '../specs/BlinkCameraNativeComponent';
import {
  parseBlinkDetectedEvent,
  parseCameraErrorEvent,
  parseFaceStatusEvent,
} from '../features/blink/blinkEvents';
import type {
  BlinkEventPayload,
  CameraErrorPayload,
  CameraFacing,
  FaceStatusPayload,
} from '../types';

export interface BlinkCameraProps {
  cameraFacing: CameraFacing;
  isActive: boolean;
  countingEnabled?: boolean;
  resetSignal?: number;
  style?: ViewStyle;
  onBlinkDetected?: (event: BlinkEventPayload) => void;
  onFaceStatusChange?: (event: FaceStatusPayload) => void;
  onCameraError?: (event: CameraErrorPayload) => void;
}

export const BlinkCamera: React.FC<BlinkCameraProps> = React.memo(
  ({
    cameraFacing,
    isActive,
    countingEnabled = true,
    resetSignal = 0,
    style,
    onBlinkDetected,
    onFaceStatusChange,
    onCameraError,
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

    return (
      <BlinkCameraNativeComponent
        style={[styles.camera, style]}
        cameraFacing={cameraFacing}
        isActive={isActive}
        countingEnabled={countingEnabled}
        resetSignal={resetSignal}
        onBlinkDetected={handleBlink}
        onFaceStatusChange={handleFaceStatus}
        onCameraError={handleCameraError}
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
