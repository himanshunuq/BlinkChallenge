import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { defaultMonotonicClock } from '../features/game/timerManager';
import { saveGazeSession } from '../features/eyegaze/gazeHistoryService';
import {
  checkCameraPermission,
  requestCameraPermission,
} from '../services/cameraPermission';
import type {
  CameraErrorPayload,
  EyeGazePayload,
  FaceStatusPayload,
  FaceStatusType,
  GazeCalibrationStage,
  GazeDirection,
  GazeQuality,
  GazeSessionSummary,
  GazeTimelineSample,
  PermissionStatus,
} from '../types';

const TEST_TARGETS: readonly GazeDirection[] = [
  'CENTER',
  'LEFT',
  'RIGHT',
  'UP',
  'DOWN',
];

function createEmptyDurations(): Record<GazeDirection, number> {
  return {
    CENTER: 0,
    LEFT: 0,
    RIGHT: 0,
    UP: 0,
    DOWN: 0,
    UNKNOWN: 0,
  };
}

export function useEyeGaze(
  isFocused: boolean,
  initialCalibratedQuality: GazeQuality = 'FAIR',
) {
  const [permissionStatus, setPermissionStatus] =
    useState<PermissionStatus>('unknown');
  const [isCheckingPermission, setIsCheckingPermission] = useState(true);
  const [isAppActive, setIsAppActive] = useState(
    AppState.currentState === 'active',
  );
  const [faceStatus, setFaceStatus] = useState<FaceStatusType>('searching');
  const [faceMessage, setFaceMessage] = useState('Searching for face...');
  const [direction, setDirection] = useState<GazeDirection>('UNKNOWN');
  const [quality, setQuality] = useState<GazeQuality>('FAIR');
  const [leftEyeAvailable, setLeftEyeAvailable] = useState(false);
  const [rightEyeAvailable, setRightEyeAvailable] = useState(false);
  const [normX, setNormX] = useState(0.5);
  const [normY, setNormY] = useState(0.5);
  const [isTracking, setIsTracking] = useState(false);
  const [isTestMode, setIsTestMode] = useState(false);
  const [targetIndex, setTargetIndex] = useState(0);
  const [calibrationStage, setCalibrationStage] =
    useState<GazeCalibrationStage>('idle');
  const [calibrationProgress, setCalibrationProgress] = useState(0);
  const [calibrationSignal, setCalibrationSignal] = useState(0);
  const [calibrationQuality, setCalibrationQuality] = useState<GazeQuality>(
    initialCalibratedQuality,
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const sessionStartMsRef = useRef<number | null>(null);
  const lastSampleMsRef = useRef<number | null>(null);
  const lastDirRef = useRef<GazeDirection>('UNKNOWN');
  const durationsRef = useRef<Record<GazeDirection, number>>(
    createEmptyDurations(),
  );
  const timelineRef = useRef<GazeTimelineSample[]>([]);
  const trackingLostCountRef = useRef(0);
  const totalSamplesRef = useRef(0);
  const stableSamplesRef = useRef(0);
  const testSamplesRef = useRef(0);
  const testHitsRef = useRef(0);

  const targetDirection: GazeDirection | null = isTestMode
    ? TEST_TARGETS[targetIndex % TEST_TARGETS.length]
    : null;

  const ensurePermission = useCallback(async () => {
    setIsCheckingPermission(true);
    const current = await checkCameraPermission();
    if (current === 'granted') {
      setPermissionStatus('granted');
      setIsCheckingPermission(false);
      return;
    }
    const req = await requestCameraPermission();
    setPermissionStatus(req);
    setIsCheckingPermission(false);
  }, []);

  useEffect(() => {
    ensurePermission();
  }, [ensurePermission]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', async (next) => {
      const active = next === 'active';
      setIsAppActive(active);
      if (!active) {
        setIsTracking(false);
      } else if (isFocused) {
        const status = await checkCameraPermission();
        setPermissionStatus(status);
      }
    });
    return () => sub.remove();
  }, [isFocused]);

  // Cycle targets in Interactive Eye Gaze Test mode
  useEffect(() => {
    if (!isTracking || !isTestMode) return;
    const id = setInterval(() => {
      setTargetIndex((prev) => prev + 1);
    }, 3500);
    return () => clearInterval(id);
  }, [isTestMode, isTracking]);

  const startTracking = useCallback((withTestMode = false) => {
    const now = defaultMonotonicClock();
    sessionStartMsRef.current = now;
    lastSampleMsRef.current = now;
    lastDirRef.current = 'UNKNOWN';
    durationsRef.current = createEmptyDurations();
    timelineRef.current = [];
    trackingLostCountRef.current = 0;
    totalSamplesRef.current = 0;
    stableSamplesRef.current = 0;
    testSamplesRef.current = 0;
    testHitsRef.current = 0;
    setTargetIndex(0);
    setIsTestMode(withTestMode);
    setIsTracking(true);
    setErrorMessage(null);
  }, []);

  const stopTrackingAndSummarize =
    useCallback(async (): Promise<GazeSessionSummary> => {
      const now = defaultMonotonicClock();
      if (lastSampleMsRef.current !== null) {
        const deltaSec = Math.max(0, (now - lastSampleMsRef.current) / 1000);
        durationsRef.current[lastDirRef.current] += deltaSec;
      }

      const startMs = sessionStartMsRef.current ?? now;
      const totalDurationSec = Math.max(
        0.5,
        Math.round(((now - startMs) / 1000) * 10) / 10,
      );

      const roundedDurations: Record<GazeDirection, number> = {
        CENTER: Math.round(durationsRef.current.CENTER * 10) / 10,
        LEFT: Math.round(durationsRef.current.LEFT * 10) / 10,
        RIGHT: Math.round(durationsRef.current.RIGHT * 10) / 10,
        UP: Math.round(durationsRef.current.UP * 10) / 10,
        DOWN: Math.round(durationsRef.current.DOWN * 10) / 10,
        UNKNOWN: Math.round(durationsRef.current.UNKNOWN * 10) / 10,
      };

      const stabilityPercent =
        totalSamplesRef.current > 0
          ? Math.round((stableSamplesRef.current / totalSamplesRef.current) * 100)
          : 0;

      const targetHitPercent =
        isTestMode && testSamplesRef.current > 0
          ? Math.round((testHitsRef.current / testSamplesRef.current) * 100)
          : undefined;

      const summary: GazeSessionSummary = {
        id: `gaze_${Date.now()}`,
        date: new Date().toISOString(),
        totalDurationSec,
        durationsByDirection: roundedDurations,
        trackingLostCount: trackingLostCountRef.current,
        stabilityPercent,
        calibrationQuality,
        targetHitPercent,
        timeline: timelineRef.current.slice(0, 60),
      };

      setIsTracking(false);
      setIsTestMode(false);
      await saveGazeSession(summary);
      return summary;
    }, [calibrationQuality, isTestMode]);

  const startCalibration = useCallback(() => {
    setCalibrationStage('camera_setup');
    setCalibrationProgress(0);
    setErrorMessage(null);
    setCalibrationSignal((s) => s + 1);
  }, []);

  const resetCalibration = useCallback(() => {
    setCalibrationStage('idle');
    setCalibrationProgress(0);
    setCalibrationSignal(0);
    setErrorMessage(null);
  }, []);

  const handleFaceStatusChange = useCallback((event: FaceStatusPayload) => {
    setFaceStatus(event.type);
    setFaceMessage(event.message);
  }, []);

  const handleCameraError = useCallback((event: CameraErrorPayload) => {
    setIsTracking(false);
    setErrorMessage(event.message);
  }, []);

  const handleEyeGaze = useCallback(
    (event: EyeGazePayload) => {
      if (event.type === 'gazeTrackingError') {
        setErrorMessage(event.message || 'Gaze tracking error.');
        setCalibrationStage(event.calibrationStage);
        setCalibrationProgress(event.calibrationProgress);
        return;
      }

      if (event.type === 'gazeCalibrationCompleted') {
        setCalibrationStage('completed');
        setCalibrationProgress(1);
        setCalibrationQuality(event.quality);
        setErrorMessage(null);
        return;
      }

      setDirection(event.direction);
      setQuality(event.quality);
      setLeftEyeAvailable(event.leftEyeAvailable);
      setRightEyeAvailable(event.rightEyeAvailable);
      setNormX(event.normX);
      setNormY(event.normY);
      setCalibrationStage(event.calibrationStage);
      setCalibrationProgress(event.calibrationProgress);

      if (!isTracking) return;

      const now = defaultMonotonicClock();
      const prevMs = lastSampleMsRef.current ?? now;
      const deltaSec = Math.max(0, (now - prevMs) / 1000);
      durationsRef.current[lastDirRef.current] += deltaSec;
      lastSampleMsRef.current = now;

      if (
        event.direction === 'UNKNOWN' &&
        lastDirRef.current !== 'UNKNOWN'
      ) {
        trackingLostCountRef.current += 1;
      }

      totalSamplesRef.current += 1;
      if (event.direction !== 'UNKNOWN' && event.direction === lastDirRef.current) {
        stableSamplesRef.current += 1;
      }

      if (isTestMode && targetDirection) {
        testSamplesRef.current += 1;
        if (event.direction === targetDirection) {
          testHitsRef.current += 1;
        }
      }

      lastDirRef.current = event.direction;

      const offsetSec =
        Math.round(((now - (sessionStartMsRef.current ?? now)) / 1000) * 10) /
        10;
      const lastTimeline = timelineRef.current[timelineRef.current.length - 1];
      if (
        !lastTimeline ||
        lastTimeline.direction !== event.direction ||
        offsetSec - lastTimeline.offsetSec >= 0.8
      ) {
        timelineRef.current.push({
          direction: event.direction,
          offsetSec,
        });
      }
    },
    [isTestMode, isTracking, targetDirection],
  );

  return {
    permissionStatus,
    isCheckingPermission,
    isAppActive,
    faceStatus,
    faceMessage,
    direction,
    quality,
    leftEyeAvailable,
    rightEyeAvailable,
    normX,
    normY,
    isTracking,
    isTestMode,
    targetDirection,
    calibrationStage,
    calibrationProgress,
    calibrationSignal,
    calibrationQuality,
    errorMessage,
    ensurePermission,
    startTracking,
    stopTrackingAndSummarize,
    startCalibration,
    resetCalibration,
    handleFaceStatusChange,
    handleCameraError,
    handleEyeGaze,
  };
}
