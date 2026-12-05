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

export interface NativeBlinkCameraProps extends ViewProps {
  cameraFacing?: CodegenTypes.WithDefault<'front' | 'back', 'front'>;
  isActive?: CodegenTypes.WithDefault<boolean, false>;
  countingEnabled?: CodegenTypes.WithDefault<boolean, true>;
  resetSignal?: CodegenTypes.WithDefault<CodegenTypes.Int32, 0>;
  onBlinkDetected?: CodegenTypes.DirectEventHandler<BlinkDetectedEvent>;
  onFaceStatusChange?: CodegenTypes.DirectEventHandler<FaceStatusChangeEvent>;
  onCameraError?: CodegenTypes.DirectEventHandler<CameraErrorEvent>;
}

export default codegenNativeComponent<NativeBlinkCameraProps>(
  'BlinkCamera',
) as HostComponent<NativeBlinkCameraProps>;
