import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { appColors } from '../constants/appColors';

interface GameTimerProps {
  remainingSeconds: number;
  totalSeconds: number;
  isPaused?: boolean;
  size?: number;
}

export function formatTimerSeconds(totalSec: number): string {
  const clamped = Math.max(0, Math.ceil(totalSec));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const GameTimer: React.FC<GameTimerProps> = React.memo(
  ({ remainingSeconds, totalSeconds, isPaused = false, size = 108 }) => {
    const progress =
      totalSeconds > 0
        ? Math.max(0, Math.min(1, remainingSeconds / totalSeconds))
        : 0;
    const isUrgent = remainingSeconds <= 5 && remainingSeconds > 0;
    const ringColor = isPaused
      ? appColors.warning
      : isUrgent
        ? appColors.danger
        : appColors.primary;

    const degrees = progress * 360;
    const rightRotation = Math.min(degrees, 180);
    const leftRotation = Math.max(0, degrees - 180);
    const borderWidth = 6;
    const half = size / 2;

    return (
      <View
        style={[
          styles.wrapper,
          { width: size, height: size, borderRadius: half },
        ]}
      >
        <View
          style={[
            styles.trackRing,
            {
              width: size,
              height: size,
              borderRadius: half,
              borderWidth,
            },
          ]}
        />

        {/* Right half arc (0 - 180 deg) */}
        <View
          style={[
            styles.halfClip,
            { width: half, height: size, left: half },
          ]}
        >
          <View
            style={[
              styles.halfCircle,
              {
                width: size,
                height: size,
                borderRadius: half,
                borderWidth,
                borderColor: ringColor,
                left: -half,
                transform: [{ rotate: `${rightRotation - 180}deg` }],
              },
            ]}
          />
        </View>

        {/* Left half arc (180 - 360 deg) */}
        {degrees > 180 && (
          <View
            style={[
              styles.halfClip,
              styles.leftZero,
              { width: half, height: size },
            ]}
          >
            <View
              style={[
                styles.halfCircle,
                styles.leftZero,
                {
                  width: size,
                  height: size,
                  borderRadius: half,
                  borderWidth,
                  borderColor: ringColor,
                  transform: [{ rotate: `${leftRotation - 180}deg` }],
                },
              ]}
            />
          </View>
        )}

        <View
          style={[
            styles.innerCircle,
            {
              width: size - borderWidth * 2 - 4,
              height: size - borderWidth * 2 - 4,
              borderRadius: (size - borderWidth * 2 - 4) / 2,
            },
          ]}
        >
          <Text
            style={[
              styles.timeText,
              isUrgent && !isPaused && styles.urgentText,
              isPaused && styles.pausedText,
            ]}
          >
            {formatTimerSeconds(remainingSeconds)}
          </Text>
          <Text style={styles.subLabel}>
            {isPaused ? 'PAUSED' : `${totalSeconds}s`}
          </Text>
        </View>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  trackRing: {
    position: 'absolute',
    borderColor: 'rgba(148, 163, 184, 0.22)',
  },
  halfClip: {
    position: 'absolute',
    top: 0,
    overflow: 'hidden',
  },
  halfCircle: {
    position: 'absolute',
    top: 0,
  },
  leftZero: {
    left: 0,
  },
  innerCircle: {
    backgroundColor: appColors.overlayGlass,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeText: {
    fontSize: 22,
    fontWeight: '800',
    color: appColors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  urgentText: {
    color: appColors.danger,
  },
  pausedText: {
    color: appColors.warning,
  },
  subLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: appColors.textSecondary,
    letterSpacing: 1,
    marginTop: 1,
  },
});
