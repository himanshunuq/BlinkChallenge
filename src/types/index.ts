export type CameraFacing = 'front' | 'back';

export type FaceStatusType =
  | 'searching'
  | 'cameraReady'
  | 'faceDetected'
  | 'faceLost'
  | 'faceNotCentered'
  | 'lowLight'
  | 'detectionUnavailable';

export type DetectionStatus =
  | 'idle'
  | 'initializing'
  | 'ready'
  | 'tracking'
  | 'interrupted'
  | 'error';

export type PermissionStatus =
  | 'unknown'
  | 'granted'
  | 'denied'
  | 'permanently_denied'
  | 'unavailable';

export interface BlinkEventPayload {
  type: 'blinkDetected';
  count: number;
  timestamp: number;
}

export interface FaceStatusPayload {
  type: FaceStatusType;
  message: string;
  calibrationReady: boolean;
  calibrationProgress: number;
  leftEyeOpenProbability: number;
  rightEyeOpenProbability: number;
}

export interface CameraErrorPayload {
  type: 'cameraError';
  code: string;
  message: string;
}

export type GameCompletionStatus = 'completed' | 'stopped';

export interface GameSession {
  id: string;
  date: string;
  duration: number;
  activeDuration: number;
  blinkCount: number;
  blinksPerMinute: number;
  cameraFacing: CameraFacing;
  completionStatus: GameCompletionStatus;
}

export type AnalysisMode = 'blink' | 'eyeOpenness' | 'eyeShape' | 'eyeGaze';

export type GazeDirection =
  | 'CENTER'
  | 'LEFT'
  | 'RIGHT'
  | 'UP'
  | 'DOWN'
  | 'UNKNOWN';

export type GazeQuality = 'GOOD' | 'FAIR' | 'POOR';

export type GazeCalibrationStage =
  | 'idle'
  | 'camera_setup'
  | 'center'
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'completed'
  | 'failed';

export type EyeGazeEventType =
  | 'gazeDirectionChanged'
  | 'gazeTrackingStarted'
  | 'gazeTrackingStopped'
  | 'gazeCalibrationStarted'
  | 'gazeCalibrationCompleted'
  | 'gazeTrackingLost'
  | 'gazeTrackingQualityChanged'
  | 'gazeTrackingError';

export interface EyeGazePayload {
  type: EyeGazeEventType;
  direction: GazeDirection;
  quality: GazeQuality;
  leftEyeAvailable: boolean;
  rightEyeAvailable: boolean;
  normX: number;
  normY: number;
  calibrationStage: GazeCalibrationStage;
  calibrationProgress: number;
  message: string;
  timestamp: number;
}

export interface GazeTimelineSample {
  direction: GazeDirection;
  offsetSec: number;
}

export interface GazeSessionSummary {
  id: string;
  date: string;
  totalDurationSec: number;
  durationsByDirection: Record<GazeDirection, number>;
  trackingLostCount: number;
  stabilityPercent: number;
  calibrationQuality: GazeQuality;
  targetHitPercent?: number;
  timeline: GazeTimelineSample[];
}

export type EyeCalibrationStage =
  | 'idle'
  | 'face_position'
  | 'natural_baseline'
  | 'comfortable_max'
  | 'completed'
  | 'failed';

export type MeasurementQuality = 'good' | 'fair' | 'poor';

export type EyeMeasurementEventType =
  | 'eyeMeasurementUpdated'
  | 'eyeCalibrationStarted'
  | 'eyeCalibrationCompleted'
  | 'eyeMeasurementUnavailable'
  | 'eyeMeasurementQualityChanged'
  | 'eyeMeasurementError';

export interface EyeMeasurementPayload {
  type: EyeMeasurementEventType;
  leftOpenness: number;
  rightOpenness: number;
  symmetryDifference: number;
  leftProbability: number;
  rightProbability: number;
  leftEar: number;
  rightEar: number;
  isStable: boolean;
  quality: MeasurementQuality;
  calibrationStage: EyeCalibrationStage;
  calibrationProgress: number;
  naturalBaseline: number;
  comfortableMax: number;
  maxLeft: number;
  maxRight: number;
  message: string;
  timestamp: number;
}

export interface EyeOpennessResultSummary {
  leftOpenness: number;
  rightOpenness: number;
  naturalBaseline: number;
  comfortableMax: number;
  symmetryDifference: number;
  quality: MeasurementQuality;
  leftEar: number;
  rightEar: number;
  date: string;
}

export interface EyeShapeCapturedPayload {
  type: 'eyeShapeCaptured';
  uri: string;
  timestamp: number;
}

export interface EyeGeometricMetrics {
  aspectRatio: number;
  canthalTiltDegrees: number;
  widthPx: number;
  heightPx: number;
  openProbability: number;
}

export interface EyeShapeAnalysisResult {
  isReliable: boolean;
  primaryShape: string;
  secondaryCharacteristics: string[];
  leftEyeResult: string;
  rightEyeResult: string;
  imageQuality: MeasurementQuality;
  explanation: string;
  limitationNote: string;
  leftMetrics?: EyeGeometricMetrics;
  rightMetrics?: EyeGeometricMetrics;
}

export type RootStackParamList = {
  Splash: undefined;
  Home: undefined;
  CameraSetup: undefined;
  Calibration: undefined;
  Game: undefined;
  Result: {
    session: GameSession;
    previousBest: number;
    isNewBest: boolean;
  };
  History: undefined;
  Settings: undefined;
  EyeOpenness: undefined;
  EyeOpennessResult: {
    summary: EyeOpennessResultSummary;
  };
  EyeShapeCapture: undefined;
  EyeShapeResult: {
    result: EyeShapeAnalysisResult;
    tempImageUri: string;
  };
  EyeGaze: {
    calibrated?: boolean;
    calibrationQuality?: GazeQuality;
  } | undefined;
  EyeGazeCalibration: undefined;
  EyeGazeResult: {
    summary: GazeSessionSummary;
  };
  Tutorial: {
    fromSettings?: boolean;
  } | undefined;
};
