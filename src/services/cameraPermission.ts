import { Linking, PermissionsAndroid, Platform } from 'react-native';
import type { PermissionStatus } from '../types';

export async function checkCameraPermission(): Promise<PermissionStatus> {
  if (Platform.OS !== 'android') {
    return 'unavailable';
  }

  try {
    const granted = await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.CAMERA,
    );
    return granted ? 'granted' : 'denied';
  } catch {
    return 'unavailable';
  }
}

export async function requestCameraPermission(): Promise<PermissionStatus> {
  if (Platform.OS !== 'android') {
    return 'unavailable';
  }

  try {
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.CAMERA,
      {
        title: 'Camera Access for Blink Challenge',
        message:
          'Blink Challenge uses your camera locally on-device to detect eye blinks in real time. No photos or videos are saved or uploaded.',
        buttonPositive: 'Allow Camera',
        buttonNegative: 'Not Now',
      },
    );

    if (result === PermissionsAndroid.RESULTS.GRANTED) {
      return 'granted';
    }
    if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
      return 'permanently_denied';
    }
    return 'denied';
  } catch {
    return 'unavailable';
  }
}

export async function openAppSettings(): Promise<boolean> {
  try {
    await Linking.openSettings();
    return true;
  } catch {
    return false;
  }
}
