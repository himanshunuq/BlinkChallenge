import type { NativeSyntheticEvent } from 'react-native';
import type {
  BlinkDetectedEvent,
  CameraErrorEvent,
  EyeGazeEvent,
  EyeMeasurementEvent,
  EyeShapeCapturedEvent,
  FaceStatusChangeEvent,
} from '../../specs/BlinkCameraNativeComponent';
import type {
  BlinkEventPayload,
  CameraErrorPayload,
  EyeCalibrationStage,
  EyeGazeEventType,
  EyeGazePayload,
  EyeMeasurementEventType,
  EyeMeasurementPayload,
  EyeShapeCapturedPayload,
  FaceStatusPayload,
  FaceStatusType,
  GazeCalibrationStage,
  GazeDirection,
  GazeQuality,
  MeasurementQuality,
} from '../../types';

const VALID_FACE_STATUSES: ReadonlySet<string> = new Set([
  'searching',
  'cameraReady',
  'faceDetected',
  'faceLost',
  'faceNotCentered',
  'lowLight',
  'detectionUnavailable',
]);

export function parseBlinkDetectedEvent(
  event: NativeSyntheticEvent<BlinkDetectedEvent>,
): BlinkEventPayload {
  const { count, timestamp } = event.nativeEvent;
  return {
    type: 'blinkDetected',
    count: Math.max(0, Math.floor(count)),
    timestamp,
  };
}

export function parseFaceStatusEvent(
  event: NativeSyntheticEvent<FaceStatusChangeEvent>,
): FaceStatusPayload {
  const native = event.nativeEvent;
  const type: FaceStatusType = VALID_FACE_STATUSES.has(native.type)
    ? (native.type as FaceStatusType)
    : 'searching';

  return {
    type,
    message: native.message || 'Searching for face...',
    calibrationReady: Boolean(native.calibrationReady),
    calibrationProgress: Number.isFinite(native.calibrationProgress)
      ? Math.max(0, Math.min(1, native.calibrationProgress))
      : 0,
    leftEyeOpenProbability: native.leftEyeOpenProbability,
    rightEyeOpenProbability: native.rightEyeOpenProbability,
  };
}

export function parseCameraErrorEvent(
  event: NativeSyntheticEvent<CameraErrorEvent>,
): CameraErrorPayload {
  const { code, message } = event.nativeEvent;
  return {
    type: 'cameraError',
    code: code || 'CAMERA_ERROR',
    message: message || 'Camera error occurred.',
  };
}

const VALID_EYE_TYPES: ReadonlySet<string> = new Set([
  'eyeMeasurementUpdated',
  'eyeCalibrationStarted',
  'eyeCalibrationCompleted',
  'eyeMeasurementUnavailable',
  'eyeMeasurementQualityChanged',
  'eyeMeasurementError',
]);

const VALID_STAGES: ReadonlySet<string> = new Set([
  'idle',
  'face_position',
  'natural_baseline',
  'comfortable_max',
  'completed',
  'failed',
]);

export function parseEyeMeasurementEvent(
  event: NativeSyntheticEvent<EyeMeasurementEvent>,
): EyeMeasurementPayload {
  const n = event.nativeEvent;
  const type: EyeMeasurementEventType = VALID_EYE_TYPES.has(n.type)
    ? (n.type as EyeMeasurementEventType)
    : 'eyeMeasurementUpdated';
  const quality: MeasurementQuality =
    n.quality === 'good' || n.quality === 'poor' ? n.quality : 'fair';
  const calibrationStage: EyeCalibrationStage = VALID_STAGES.has(
    n.calibrationStage,
  )
    ? (n.calibrationStage as EyeCalibrationStage)
    : 'idle';

  return {
    type,
    leftOpenness: n.leftOpenness,
    rightOpenness: n.rightOpenness,
    symmetryDifference: n.symmetryDifference,
    leftProbability: n.leftProbability,
    rightProbability: n.rightProbability,
    leftEar: n.leftEar,
    rightEar: n.rightEar,
    isStable: Boolean(n.isStable),
    quality,
    calibrationStage,
    calibrationProgress: Number.isFinite(n.calibrationProgress)
      ? Math.max(0, Math.min(1, n.calibrationProgress))
      : 0,
    naturalBaseline: n.naturalBaseline,
    comfortableMax: n.comfortableMax,
    maxLeft: n.maxLeft,
    maxRight: n.maxRight,
    message: n.message || '',
    timestamp: n.timestamp,
  };
}

export function parseEyeShapeCapturedEvent(
  event: NativeSyntheticEvent<EyeShapeCapturedEvent>,
): EyeShapeCapturedPayload {
  const { uri, timestamp } = event.nativeEvent;
  return {
    type: 'eyeShapeCaptured',
    uri: uri || '',
    timestamp,
  };
}

const VALID_GAZE_TYPES: ReadonlySet<string> = new Set([
  'gazeDirectionChanged',
  'gazeTrackingStarted',
  'gazeTrackingStopped',
  'gazeCalibrationStarted',
  'gazeCalibrationCompleted',
  'gazeTrackingLost',
  'gazeTrackingQualityChanged',
  'gazeTrackingError',
]);

const VALID_GAZE_DIRS: ReadonlySet<string> = new Set([
  'CENTER',
  'LEFT',
  'RIGHT',
  'UP',
  'DOWN',
  'UNKNOWN',
]);

const VALID_GAZE_STAGES: ReadonlySet<string> = new Set([
  'idle',
  'camera_setup',
  'center',
  'left',
  'right',
  'up',
  'down',
  'completed',
  'failed',
]);

export function parseEyeGazeEvent(
  event: NativeSyntheticEvent<EyeGazeEvent>,
): EyeGazePayload {
  const n = event.nativeEvent;
  const type: EyeGazeEventType = VALID_GAZE_TYPES.has(n.type)
    ? (n.type as EyeGazeEventType)
    : 'gazeDirectionChanged';
  const direction: GazeDirection = VALID_GAZE_DIRS.has(n.direction)
    ? (n.direction as GazeDirection)
    : 'UNKNOWN';
  const quality: GazeQuality =
    n.quality === 'GOOD' || n.quality === 'POOR' ? n.quality : 'FAIR';
  const calibrationStage: GazeCalibrationStage = VALID_GAZE_STAGES.has(
    n.calibrationStage,
  )
    ? (n.calibrationStage as GazeCalibrationStage)
    : 'idle';

  return {
    type,
    direction,
    quality,
    leftEyeAvailable: Boolean(n.leftEyeAvailable),
    rightEyeAvailable: Boolean(n.rightEyeAvailable),
    normX: Number.isFinite(n.normX) ? n.normX : 0.5,
    normY: Number.isFinite(n.normY) ? n.normY : 0.5,
    calibrationStage,
    calibrationProgress: Number.isFinite(n.calibrationProgress)
      ? Math.max(0, Math.min(1, n.calibrationProgress))
      : 0,
    message: n.message || '',
    timestamp: n.timestamp,
  };
}
