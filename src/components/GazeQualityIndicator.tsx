import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { appColors } from '../constants/appColors';
import type { GazeQuality } from '../types';

interface GazeQualityIndicatorProps {
  quality: GazeQuality;
  leftEyeAvailable: boolean;
  rightEyeAvailable: boolean;
}

export const GazeQualityIndicator: React.FC<GazeQualityIndicatorProps> =
  React.memo(({ quality, leftEyeAvailable, rightEyeAvailable }) => {
    const color =
      quality === 'GOOD'
        ? appColors.success
        : quality === 'FAIR'
          ? appColors.warning
          : appColors.danger;

    return (
      <View style={styles.container}>
        <View style={styles.eyeCol}>
          <Text style={styles.eyeLabel}>
            Left Eye:{' '}
            <Text style={leftEyeAvailable ? styles.ok : styles.lost}>
              {leftEyeAvailable ? 'Tracking' : 'Lost'}
            </Text>
          </Text>
          <Text style={styles.eyeLabel}>
            Right Eye:{' '}
            <Text style={rightEyeAvailable ? styles.ok : styles.lost}>
              {rightEyeAvailable ? 'Tracking' : 'Lost'}
            </Text>
          </Text>
        </View>
        <View style={[styles.badge, { borderColor: color }]}>
          <View style={[styles.dot, { backgroundColor: color }]} />
          <Text style={styles.badgeText}>Quality: {quality}</Text>
        </View>
      </View>
    );
  });

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: appColors.overlayGlass,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
  },
  eyeCol: {
    gap: 2,
  },
  eyeLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: appColors.textSecondary,
  },
  ok: {
    color: appColors.success,
  },
  lost: {
    color: appColors.warning,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: appColors.surfaceElevated,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: appColors.textPrimary,
  },
});
