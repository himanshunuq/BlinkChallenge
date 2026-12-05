import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { appColors } from '../constants/appColors';

interface EyeOpennessMeterProps {
  label: string;
  value: number | null;
  ear?: number | null;
  accentColor?: string;
}

export const EyeOpennessMeter: React.FC<EyeOpennessMeterProps> = React.memo(
  ({ label, value, ear, accentColor = appColors.primary }) => {
    const clamped =
      value !== null && Number.isFinite(value)
        ? Math.max(0, Math.min(100, value))
        : null;

    return (
      <View style={styles.container}>
        <View style={styles.topRow}>
          <Text style={styles.label}>{label}</Text>
          <Text style={[styles.value, { color: accentColor }]}>
            {clamped !== null ? `${Math.round(clamped)} / 100` : '-- / 100'}
          </Text>
        </View>
        <View style={styles.track}>
          <View
            style={[
              styles.fill,
              {
                width: clamped !== null ? `${clamped}%` : '0%',
                backgroundColor: accentColor,
              },
            ]}
          />
        </View>
        {ear !== undefined && ear !== null && ear >= 0 ? (
          <Text style={styles.earText}>EAR: {ear.toFixed(3)}</Text>
        ) : null}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: appColors.textPrimary,
  },
  value: {
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 10,
    borderRadius: 5,
    backgroundColor: appColors.surfaceElevated,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 5,
  },
  earText: {
    fontSize: 11,
    color: appColors.textMuted,
    fontVariant: ['tabular-nums'],
  },
});
