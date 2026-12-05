import type { BlinkDetectorStatusInfo, FaceStatusType } from './blinkTypes';

export function getFaceStatusInfo(
  status: FaceStatusType,
  nativeMessage?: string,
): BlinkDetectorStatusInfo {
  switch (status) {
    case 'faceDetected':
      return {
        status,
        label: nativeMessage || 'Face detected. Ready to play.',
        isReady: true,
        tone: 'success',
      };
    case 'cameraReady':
      return {
        status,
        label: 'Searching for face...',
        isReady: false,
        tone: 'neutral',
      };
    case 'faceNotCentered':
      return {
        status,
        label: nativeMessage || 'Move your face to the center.',
        isReady: false,
        tone: 'warning',
      };
    case 'lowLight':
      return {
        status,
        label: nativeMessage || 'Improve lighting.',
        isReady: false,
        tone: 'warning',
      };
    case 'detectionUnavailable':
      return {
        status,
        label: nativeMessage || 'Eye tracking unavailable.',
        isReady: false,
        tone: 'danger',
      };
    case 'faceLost':
      return {
        status,
        label: nativeMessage || 'Searching for face...',
        isReady: false,
        tone: 'warning',
      };
    case 'searching':
    default:
      return {
        status: 'searching',
        label: nativeMessage || 'Searching for face...',
        isReady: false,
        tone: 'neutral',
      };
  }
}

export function formatEyeProbability(prob: number): string {
  if (!Number.isFinite(prob) || prob < 0) {
    return '--';
  }
  return `${Math.round(Math.max(0, Math.min(1, prob)) * 100)}%`;
}
