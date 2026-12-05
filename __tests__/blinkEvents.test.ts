import type { NativeSyntheticEvent } from 'react-native';
import {
  parseBlinkDetectedEvent,
  parseCameraErrorEvent,
  parseFaceStatusEvent,
} from '../src/features/blink/blinkEvents';
import {
  formatEyeProbability,
  getFaceStatusInfo,
} from '../src/features/blink/blinkUtils';
import type {
  BlinkDetectedEvent,
  CameraErrorEvent,
  FaceStatusChangeEvent,
} from '../src/specs/BlinkCameraNativeComponent';

describe('Native Blink Event Parsers and Utils', () => {
  test('parses blinkDetected event', () => {
    const synthetic = {
      nativeEvent: {
        type: 'blinkDetected',
        count: 12,
        timestamp: 1733456789000,
      },
    } as NativeSyntheticEvent<BlinkDetectedEvent>;

    expect(parseBlinkDetectedEvent(synthetic)).toEqual({
      type: 'blinkDetected',
      count: 12,
      timestamp: 1733456789000,
    });
  });

  test('parses faceStatusChange and maps status labels', () => {
    const synthetic = {
      nativeEvent: {
        type: 'lowLight',
        message: 'Improve lighting',
        calibrationReady: false,
        calibrationProgress: 0.4,
        leftEyeOpenProbability: 0.85,
        rightEyeOpenProbability: 0.82,
      },
    } as NativeSyntheticEvent<FaceStatusChangeEvent>;

    const parsed = parseFaceStatusEvent(synthetic);
    expect(parsed.type).toBe('lowLight');
    expect(getFaceStatusInfo(parsed.type, parsed.message)).toEqual({
      status: 'lowLight',
      label: 'Improve lighting',
      isReady: false,
      tone: 'warning',
    });
  });

  test('parses cameraError event and formats eye probabilities', () => {
    const synthetic = {
      nativeEvent: {
        type: 'cameraError',
        code: 'CAMERA_UNAVAILABLE',
        message: 'Rear camera not found',
      },
    } as NativeSyntheticEvent<CameraErrorEvent>;

    expect(parseCameraErrorEvent(synthetic)).toEqual({
      type: 'cameraError',
      code: 'CAMERA_UNAVAILABLE',
      message: 'Rear camera not found',
    });
    expect(formatEyeProbability(0.876)).toBe('88%');
    expect(formatEyeProbability(-1)).toBe('--');
  });
});
