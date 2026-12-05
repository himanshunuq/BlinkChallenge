import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { appColors } from '../constants/appColors';
import { EyeOpennessMeter } from './EyeOpennessMeter';

interface EyeMeasurementCardProps {
  leftOpenness: number | null;
  rightOpenness: number | null;
  leftEar?: number | null;
  rightEar?: number | null;
}

export const EyeMeasurementCard: React.FC<EyeMeasurementCardProps> = React.memo(
  ({ leftOpenness, rightOpenness, leftEar, rightEar }) => {
    return (
      <View style={styles.card}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>Eye Openness Index (0–100)</Text>
          <Text style={styles.badge}>ESTIMATE</Text>
        </View>
        <EyeOpennessMeter
          label="Left Eye"
          value={leftOpenness}
          ear={leftEar}
          accentColor={appColors.primary}
        />
        <EyeOpennessMeter
          label="Right Eye"
          value={rightOpenness}
          ear={rightEar}
          accentColor={appColors.secondary}
        />
      </View>
    );
  },
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: appColors.surface,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 14,
    fontWeight: '800',
    color: appColors.textPrimary,
  },
  badge: {
    fontSize: 10,
    fontWeight: '800',
    color: appColors.textSecondary,
    backgroundColor: appColors.surfaceElevated,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: 'hidden',
  },
});
