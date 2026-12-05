import type {
  BlinkEventPayload,
  CameraErrorPayload,
  FaceStatusPayload,
  FaceStatusType,
} from '../../types';

export type {
  BlinkEventPayload,
  CameraErrorPayload,
  FaceStatusPayload,
  FaceStatusType,
};

export interface BlinkDetectorStatusInfo {
  status: FaceStatusType;
  label: string;
  isReady: boolean;
  tone: 'success' | 'warning' | 'danger' | 'neutral';
}
