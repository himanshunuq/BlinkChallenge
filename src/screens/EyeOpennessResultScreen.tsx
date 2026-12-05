import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EyeOpennessMeter } from '../components/EyeOpennessMeter';
import { GameButton } from '../components/GameButton';
import { appColors } from '../constants/appColors';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'EyeOpennessResult'>;

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export const EyeOpennessResultScreen: React.FC<Props> = ({
  navigation,
  route,
}) => {
  const { summary } = route.params;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.kicker}>CALIBRATION SUMMARY</Text>
          <Text style={styles.title}>Eye Openness Results</Text>
          <Text style={styles.dateText}>{formatDate(summary.date)}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Left vs Right Comparison</Text>
          <EyeOpennessMeter
            label="Left Eye (Comfortable Max Index)"
            value={summary.leftOpenness}
            ear={summary.leftEar}
            accentColor={appColors.primary}
          />
          <EyeOpennessMeter
            label="Right Eye (Comfortable Max Index)"
            value={summary.rightOpenness}
            ear={summary.rightEar}
            accentColor={appColors.secondary}
          />
          <View style={styles.diffBox}>
            <Text style={styles.diffLabel}>Left–Right Difference</Text>
            <Text style={styles.diffValue}>
              {Math.round(summary.symmetryDifference)} points
            </Text>
          </View>
        </View>

        <View style={styles.grid}>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>NATURAL BASELINE</Text>
            <Text style={styles.metricValue}>
              {Math.round(summary.naturalBaseline)}
            </Text>
            <Text style={styles.metricHint}>Index (0–100)</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>COMFORTABLE MAX</Text>
            <Text style={styles.metricValue}>
              {Math.round(summary.comfortableMax)}
            </Text>
            <Text style={styles.metricHint}>Index (0–100)</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>CALIBRATION QUALITY</Text>
            <Text style={styles.metricValue}>
              {summary.quality.toUpperCase()}
            </Text>
            <Text style={styles.metricHint}>Tracking confidence</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>SYMMETRY DELTA</Text>
            <Text style={styles.metricValue}>
              {Math.round(summary.symmetryDifference)}
            </Text>
            <Text style={styles.metricHint}>Absolute points</Text>
          </View>
        </View>

        <View style={styles.noteCard}>
          <Text style={styles.noteTitle}>Measurement Note</Text>
          <Text style={styles.noteBody}>
            Values are camera-based estimates computed on-device from Eye Aspect Ratio (EAR) and ML Kit eye-open confidence. Small differences between left and right measurements can result from lighting, camera angle, or natural variation and do not constitute a medical diagnosis.
          </Text>
        </View>

        <View style={styles.actions}>
          <GameButton
            title="Measure Again"
            onPress={() => navigation.replace('EyeOpenness')}
          />
          <GameButton
            title="Back to Home"
            variant="secondary"
            onPress={() => navigation.popToTop()}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: appColors.background,
  },
  content: {
    padding: 20,
    gap: 16,
    paddingBottom: 32,
  },
  header: {
    alignItems: 'center',
    gap: 4,
  },
  kicker: {
    color: appColors.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.8,
  },
  title: {
    color: appColors.textPrimary,
    fontSize: 26,
    fontWeight: '900',
  },
  dateText: {
    color: appColors.textMuted,
    fontSize: 12,
  },
  card: {
    backgroundColor: appColors.surface,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    gap: 14,
  },
  cardTitle: {
    color: appColors.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  diffBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: appColors.surfaceElevated,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
  },
  diffLabel: {
    color: appColors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  diffValue: {
    color: appColors.primary,
    fontSize: 16,
    fontWeight: '900',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metricCard: {
    width: '48%',
    backgroundColor: appColors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    gap: 4,
  },
  metricLabel: {
    color: appColors.textSecondary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  metricValue: {
    color: appColors.textPrimary,
    fontSize: 24,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  metricHint: {
    color: appColors.textMuted,
    fontSize: 11,
  },
  noteCard: {
    backgroundColor: appColors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    gap: 6,
  },
  noteTitle: {
    color: appColors.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  noteBody: {
    color: appColors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  actions: {
    gap: 10,
  },
});
