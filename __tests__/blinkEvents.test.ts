import type { NativeSyntheticEvent } from 'react-native';
import {
  parseBlinkDetectedEvent,
  parseCameraErrorEvent,
  parseEyeGazeEvent,
  parseEyeMeasurementEvent,
  parseEyeShapeCapturedEvent,
  parseFaceStatusEvent,
} from '../src/features/blink/blinkEvents';
import { EYE_SHAPE_CATALOG } from '../src/features/eyeshape/eyeShapeCatalog';
import {
  formatEyeProbability,
  getFaceStatusInfo,
} from '../src/features/blink/blinkUtils';
import type {
  BlinkDetectedEvent,
  CameraErrorEvent,
  EyeGazeEvent,
  EyeMeasurementEvent,
  EyeShapeCapturedEvent,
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

  test('parses eyeMeasurement event for openness & calibration', () => {
    const synthetic = {
      nativeEvent: {
        type: 'eyeMeasurementUpdated',
        leftOpenness: 82,
        rightOpenness: 78,
        symmetryDifference: 4,
        leftProbability: 0.91,
        rightProbability: 0.86,
        leftEar: 0.34,
        rightEar: 0.32,
        isStable: true,
        quality: 'good',
        calibrationStage: 'natural_baseline',
        calibrationProgress: 0.5,
        naturalBaseline: -1,
        comfortableMax: -1,
        maxLeft: -1,
        maxRight: -1,
        message: 'Face detected',
        timestamp: 1733456789000,
      },
    } as NativeSyntheticEvent<EyeMeasurementEvent>;

    const parsed = parseEyeMeasurementEvent(synthetic);
    expect(parsed.type).toBe('eyeMeasurementUpdated');
    expect(parsed.leftOpenness).toBe(82);
    expect(parsed.rightOpenness).toBe(78);
    expect(parsed.symmetryDifference).toBe(4);
    expect(parsed.quality).toBe('good');
    expect(parsed.calibrationStage).toBe('natural_baseline');
  });

  test('parses eyeShapeCaptured event and validates 8-category catalog', () => {
    const synthetic = {
      nativeEvent: {
        type: 'eyeShapeCaptured',
        uri: 'file:///cache/eye_shape_1.jpg',
        timestamp: 1733456789000,
      },
    } as NativeSyntheticEvent<EyeShapeCapturedEvent>;

    expect(parseEyeShapeCapturedEvent(synthetic)).toEqual({
      type: 'eyeShapeCaptured',
      uri: 'file:///cache/eye_shape_1.jpg',
      timestamp: 1733456789000,
    });
    expect(EYE_SHAPE_CATALOG.length).toBe(8);
  });

  test('parses eyeGaze event cleanly', () => {
    const synthetic = {
      nativeEvent: {
        type: 'gazeDirectionChanged',
        direction: 'LEFT',
        quality: 'GOOD',
        leftEyeAvailable: true,
        rightEyeAvailable: true,
        normX: 0.34,
        normY: 0.51,
        calibrationStage: 'completed',
        calibrationProgress: 1,
        message: 'Face detected',
        timestamp: 1733456789000,
      },
    } as NativeSyntheticEvent<EyeGazeEvent>;

    const parsed = parseEyeGazeEvent(synthetic);
    expect(parsed.direction).toBe('LEFT');
    expect(parsed.quality).toBe('GOOD');
    expect(parsed.leftEyeAvailable).toBe(true);
    expect(parsed.rightEyeAvailable).toBe(true);
  });
});
