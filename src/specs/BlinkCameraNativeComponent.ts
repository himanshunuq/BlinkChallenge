import {
  codegenNativeComponent,
  type CodegenTypes,
  type HostComponent,
  type ViewProps,
} from 'react-native';

export type BlinkDetectedEvent = Readonly<{
  type: string;
  count: CodegenTypes.Int32;
  timestamp: CodegenTypes.Double;
}>;

export type FaceStatusChangeEvent = Readonly<{
  type: string;
  message: string;
  calibrationReady: boolean;
  calibrationProgress: CodegenTypes.Double;
  leftEyeOpenProbability: CodegenTypes.Double;
  rightEyeOpenProbability: CodegenTypes.Double;
}>;

export type CameraErrorEvent = Readonly<{
  type: string;
  code: string;
  message: string;
}>;

export type EyeMeasurementEvent = Readonly<{
  type: string;
  leftOpenness: CodegenTypes.Double;
  rightOpenness: CodegenTypes.Double;
  symmetryDifference: CodegenTypes.Double;
  leftProbability: CodegenTypes.Double;
  rightProbability: CodegenTypes.Double;
  leftEar: CodegenTypes.Double;
  rightEar: CodegenTypes.Double;
  isStable: boolean;
  quality: string;
  calibrationStage: string;
  calibrationProgress: CodegenTypes.Double;
  naturalBaseline: CodegenTypes.Double;
  comfortableMax: CodegenTypes.Double;
  maxLeft: CodegenTypes.Double;
  maxRight: CodegenTypes.Double;
  message: string;
  timestamp: CodegenTypes.Double;
}>;

export type EyeShapeCapturedEvent = Readonly<{
  type: string;
  uri: string;
  timestamp: CodegenTypes.Double;
}>;

export type EyeGazeEvent = Readonly<{
  type: string;
  direction: string;
  quality: string;
  leftEyeAvailable: boolean;
  rightEyeAvailable: boolean;
  normX: CodegenTypes.Double;
  normY: CodegenTypes.Double;
  calibrationStage: string;
  calibrationProgress: CodegenTypes.Double;
  message: string;
  timestamp: CodegenTypes.Double;
}>;

export interface NativeBlinkCameraProps extends ViewProps {
  cameraFacing?: CodegenTypes.WithDefault<'front' | 'back', 'front'>;
  isActive?: CodegenTypes.WithDefault<boolean, false>;
  countingEnabled?: CodegenTypes.WithDefault<boolean, true>;
  resetSignal?: CodegenTypes.WithDefault<CodegenTypes.Int32, 0>;
  analysisMode?: CodegenTypes.WithDefault<
    'blink' | 'eyeOpenness' | 'eyeShape' | 'eyeGaze',
    'blink'
  >;
  eyeCalibrationSignal?: CodegenTypes.WithDefault<CodegenTypes.Int32, 0>;
  captureSignal?: CodegenTypes.WithDefault<CodegenTypes.Int32, 0>;
  gazeCalibrationSignal?: CodegenTypes.WithDefault<CodegenTypes.Int32, 0>;
  gazeTrackingActive?: CodegenTypes.WithDefault<boolean, false>;
  onBlinkDetected?: CodegenTypes.DirectEventHandler<BlinkDetectedEvent>;
  onFaceStatusChange?: CodegenTypes.DirectEventHandler<FaceStatusChangeEvent>;
  onCameraError?: CodegenTypes.DirectEventHandler<CameraErrorEvent>;
  onEyeMeasurement?: CodegenTypes.DirectEventHandler<EyeMeasurementEvent>;
  onEyeShapeCaptured?: CodegenTypes.DirectEventHandler<EyeShapeCapturedEvent>;
  onEyeGaze?: CodegenTypes.DirectEventHandler<EyeGazeEvent>;
}

export default codegenNativeComponent<NativeBlinkCameraProps>(
  'BlinkCamera',
) as HostComponent<NativeBlinkCameraProps>;
