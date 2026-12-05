import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { appColors } from '../constants/appColors';
import type { MeasurementQuality } from '../types';

interface EyeSymmetryIndicatorProps {
  difference: number | null;
  isStable: boolean;
  quality: MeasurementQuality;
}

export const EyeSymmetryIndicator: React.FC<EyeSymmetryIndicatorProps> =
  React.memo(({ difference, isStable, quality }) => {
    const qualityColor =
      quality === 'good'
        ? appColors.success
        : quality === 'fair'
          ? appColors.warning
          : appColors.danger;

    return (
      <View style={styles.container}>
        <View style={styles.metricBlock}>
          <Text style={styles.label}>SYMMETRY DIFFERENCE</Text>
          <Text style={styles.value}>
            {difference !== null ? `${Math.round(difference)} pts` : '--'}
          </Text>
        </View>
        <View style={styles.metaBlock}>
          <View style={[styles.pill, { borderColor: qualityColor }]}>
            <View style={[styles.dot, { backgroundColor: qualityColor }]} />
            <Text style={styles.pillText}>
              Quality: {quality.toUpperCase()}
            </Text>
          </View>
          <Text style={styles.stabilityText}>
            {isStable ? 'Stable comparison' : 'Stabilizing...'}
          </Text>
        </View>
      </View>
    );
  });

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: appColors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
  },
  metricBlock: {
    gap: 2,
  },
  label: {
    fontSize: 10,
    fontWeight: '800',
    color: appColors.textSecondary,
    letterSpacing: 1.1,
  },
  value: {
    fontSize: 22,
    fontWeight: '900',
    color: appColors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  metaBlock: {
    alignItems: 'flex-end',
    gap: 4,
  },
  pill: {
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
  pillText: {
    fontSize: 11,
    fontWeight: '700',
    color: appColors.textPrimary,
  },
  stabilityText: {
    fontSize: 11,
    color: appColors.textMuted,
    fontWeight: '600',
  },
});
