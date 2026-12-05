import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GameButton } from '../components/GameButton';
import { appColors } from '../constants/appColors';
import type { GazeDirection, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'EyeGazeResult'>;

const DIRECTIONS: readonly GazeDirection[] = [
  'CENTER',
  'LEFT',
  'RIGHT',
  'UP',
  'DOWN',
  'UNKNOWN',
];

const DIR_COLORS: Record<GazeDirection, string> = {
  CENTER: appColors.primary,
  LEFT: appColors.secondary,
  RIGHT: appColors.success,
  UP: '#38BDF8',
  DOWN: '#A78BFA',
  UNKNOWN: appColors.warning,
};

export const EyeGazeResultScreen: React.FC<Props> = ({ navigation, route }) => {
  const { summary } = route.params;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.kicker}>GAZE SESSION ANALYTICS</Text>
          <Text style={styles.title}>Eye Gaze Results</Text>
        </View>

        <View style={styles.grid}>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>TOTAL DURATION</Text>
            <Text style={styles.metricValue}>{summary.totalDurationSec}s</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>STABILITY</Text>
            <Text style={styles.metricValue}>{summary.stabilityPercent}%</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>CALIBRATION</Text>
            <Text style={styles.metricValue}>{summary.calibrationQuality}</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>TRACKING LOST</Text>
            <Text style={styles.metricValue}>{summary.trackingLostCount}</Text>
          </View>
        </View>

        {summary.targetHitPercent !== undefined ? (
          <View style={styles.testCard}>
            <Text style={styles.metricLabel}>GUIDED TARGET MATCH RATE</Text>
            <Text style={styles.testValue}>{summary.targetHitPercent}%</Text>
            <Text style={styles.noteText}>
              Non-clinical directional observation score during target test.
            </Text>
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Time by Gaze Direction</Text>
          {DIRECTIONS.map((dir) => {
            const sec = summary.durationsByDirection[dir] ?? 0;
            const pct =
              summary.totalDurationSec > 0
                ? Math.min(100, Math.round((sec / summary.totalDurationSec) * 100))
                : 0;
            return (
              <View key={dir} style={styles.barItem}>
                <View style={styles.barHeader}>
                  <Text style={styles.barLabel}>{dir}</Text>
                  <Text style={styles.barValue}>
                    {sec.toFixed(1)}s ({pct}%)
                  </Text>
                </View>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      { width: `${pct}%`, backgroundColor: DIR_COLORS[dir] },
                    ]}
                  />
                </View>
              </View>
            );
          })}
        </View>

        {summary.timeline.length > 0 ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Gaze Direction Timeline</Text>
            <View style={styles.timelineRow}>
              {summary.timeline.map((sample, idx) => (
                <View
                  key={`${sample.offsetSec}_${idx}`}
                  style={[
                    styles.timelineSegment,
                    { backgroundColor: DIR_COLORS[sample.direction] },
                  ]}
                />
              ))}
            </View>
            <Text style={styles.noteText}>
              Chronological sequence from 0s to {summary.totalDurationSec}s.
            </Text>
          </View>
        ) : null}

        <View style={styles.actions}>
          <GameButton
            title="Track Again"
            onPress={() => navigation.replace('EyeGazeCalibration')}
          />
          <GameButton
            title="Back to Home"
            variant="outline"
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
    fontSize: 11,
    fontWeight: '800',
    color: appColors.primary,
    letterSpacing: 1.6,
  },
  title: {
    fontSize: 26,
    fontWeight: '900',
    color: appColors.textPrimary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metricCard: {
    width: '48%',
    backgroundColor: appColors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    gap: 4,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: appColors.textSecondary,
    letterSpacing: 1,
  },
  metricValue: {
    fontSize: 24,
    fontWeight: '900',
    color: appColors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  testCard: {
    backgroundColor: appColors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1.5,
    borderColor: appColors.primary,
    alignItems: 'center',
    gap: 4,
  },
  testValue: {
    fontSize: 34,
    fontWeight: '900',
    color: appColors.primary,
  },
  card: {
    backgroundColor: appColors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    gap: 10,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: appColors.textPrimary,
  },
  barItem: {
    gap: 4,
  },
  barHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  barLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: appColors.textPrimary,
  },
  barValue: {
    fontSize: 12,
    color: appColors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  barTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: appColors.surfaceElevated,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  timelineRow: {
    flexDirection: 'row',
    height: 18,
    borderRadius: 6,
    overflow: 'hidden',
    gap: 1,
  },
  timelineSegment: {
    flex: 1,
  },
  noteText: {
    fontSize: 11,
    color: appColors.textMuted,
  },
  actions: {
    gap: 10,
  },
});
