# Blink Challenge (Android)

**Blink Challenge** is an offline-first, camera-based AI mobile game built with **React Native CLI**, **TypeScript**, **Kotlin**, **Android CameraX**, and **Google ML Kit Face Detection**.

All camera frame processing and eye-blink detection run strictly on-device in Kotlin. No photos, videos, or facial biometric embeddings are stored or transmitted.

---

## Architecture Overview

```
React Native UI (TypeScript / Fabric)
        │
        ▼
BlinkCamera Native Component (Codegen + BlinkCameraViewManager)
        │
        ▼
Android CameraX (Preview + ImageAnalysis KEEP_ONLY_LATEST)
        │
        ▼
Google ML Kit Face Detection (Bundled Model, Fast + Classification)
        │
        ▼
Kotlin BlinkDetectionEngine (OPEN → CLOSING → CLOSED → REOPENING → OPEN)
        │
        ▼
Native Fabric EventEmitter (blinkDetected / faceStatusChange / cameraError)
        │
        ▼
Zustand Game & Settings Stores + Monotonic TimerManager + AsyncStorage
```

---

## Tech Stack & Key Dependencies

- **React Native CLI**: `0.88.1` (New Architecture / Fabric enabled)
- **TypeScript**: `6.0.3`
- **Navigation**: `@react-navigation/native`, `@react-navigation/native-stack`, `react-native-screens`
- **State & Storage**: `zustand`, `@react-native-async-storage/async-storage`, `react-native-safe-area-context`
- **Android Native**:
  - Kotlin (`2.2.0`)
  - CameraX (`androidx.camera:camera-{core,camera2,lifecycle,view}:1.7.0`)
  - Google ML Kit Face Detection (`com.google.mlkit:face-detection:16.1.7`, bundled model)

---

## Prerequisites

- Node.js `>= 22.11.0`
- JDK `17`
- Android SDK (`compileSdk 37`, `targetSdk 36`, `minSdk 24`, `buildTools 37.0.0`, NDK `27.1.12297006`)
- Physical Android device (recommended for live camera & ML Kit eye probability testing) or Android Emulator with camera enabled

---

## Setup & Installation

```bash
cd BlinkChallenge
npm install
```

---

## Running & Building

### Start Metro & Run Debug Build on Android

```bash
npm start
# In another terminal:
npm run android
```

### Build Debug APK

```bash
cd android
./gradlew assembleDebug
```

Output: `android/app/build/outputs/apk/debug/app-debug.apk`

### Build Release APK

```bash
cd android
./gradlew assembleRelease
```

Output: `android/app/build/outputs/apk/release/app-release.apk`

> **Note on Release Signing:** `android/app/build.gradle` uses the default debug keystore for `release` convenience during development. Configure a production upload keystore before distributing to Google Play.

---

## Running Tests & Static Checks

### TypeScript & ESLint

```bash
npx tsc --noEmit
npm run lint
```

### Jest Tests (Game Engine, Timer, History, Settings, Event Parsing)

```bash
npm test
```

### Kotlin Native Unit Tests (Blink Detection State Machine)

```bash
cd android
./gradlew testDebugUnitTest
```

---

## Configurable Blink Detection Thresholds

Default thresholds live in `android/app/src/main/java/com/blinkchallenge/detection/BlinkConfig.kt`:

- `closeThreshold = 0.25f`
- `openThreshold = 0.75f`
- `minimumClosedDurationMs = 40L`
- `maximumClosedDurationMs = 500L`
- `minimumOpenDurationMs = 50L`
- `asymmetryMaxDifference = 0.45f`

---

## Troubleshooting

- **Camera permission denied / permanently denied:** Use the **Open App Settings** button on the Camera Setup screen to grant Camera permission manually.
- **No face detected / eye tracking unavailable:** Ensure even front lighting, hold the phone upright, and center your face inside the oval guide.
- **Gradle Codegen changes not picked up:** Run `cd android && ./gradlew :app:generateCodegenArtifactsFromSchema` before assembling.
- **No physical device attached:** `adb devices` lists connected devices; connect via USB with USB Debugging enabled for live CameraX + ML Kit verification.
