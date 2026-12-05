import type { NativeSyntheticEvent } from 'react-native';
import type {
  BlinkDetectedEvent,
  CameraErrorEvent,
  FaceStatusChangeEvent,
} from '../../specs/BlinkCameraNativeComponent';
import type {
  BlinkEventPayload,
  CameraErrorPayload,
  FaceStatusPayload,
  FaceStatusType,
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
