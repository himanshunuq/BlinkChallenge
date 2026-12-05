import { NativeModules } from 'react-native';
import type { EyeShapeAnalysisResult } from '../types';

interface NativeEyeShapeModule {
  analyzeCapturedImage: (imageUri: string) => Promise<EyeShapeAnalysisResult>;
  saveCapturedImage: (tempUri: string) => Promise<string>;
  deleteImage: (imageUri: string) => Promise<boolean>;
}

const nativeEyeShape: NativeEyeShapeModule | undefined =
  NativeModules.EyeShapeModule;

export async function analyzeEyeShapeImage(
  imageUri: string,
): Promise<EyeShapeAnalysisResult> {
  if (!nativeEyeShape?.analyzeCapturedImage) {
    throw new Error('EyeShapeModule is unavailable on this platform.');
  }
  return nativeEyeShape.analyzeCapturedImage(imageUri);
}

export async function saveEyeShapeImage(tempUri: string): Promise<string> {
  if (!nativeEyeShape?.saveCapturedImage) {
    throw new Error('EyeShapeModule is unavailable on this platform.');
  }
  return nativeEyeShape.saveCapturedImage(tempUri);
}

export async function deleteEyeShapeImage(imageUri: string): Promise<boolean> {
  if (!nativeEyeShape?.deleteImage) {
    return false;
  }
  return nativeEyeShape.deleteImage(imageUri);
}
