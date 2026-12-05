import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GameButton } from '../components/GameButton';
import { appColors } from '../constants/appColors';
import { useGameStore } from '../store/gameStore';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Result'>;

export const ResultScreen: React.FC<Props> = ({ navigation, route }) => {
  const { session, previousBest, isNewBest } = route.params;
  const bestScore = useGameStore((s) => s.bestScore);
  const storageError = useGameStore((s) => s.storageError);

  const deltaFromPrev = session.blinkCount - previousBest;
  const comparisonText =
    previousBest === 0
      ? 'First recorded challenge'
      : deltaFromPrev > 0
        ? `+${deltaFromPrev} above previous best (${previousBest})`
        : deltaFromPrev === 0
          ? `Tied with personal best (${previousBest})`
          : `${Math.abs(deltaFromPrev)} behind personal best (${previousBest})`;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View
            style={[
              styles.statusBadge,
              session.completionStatus === 'completed'
                ? styles.completedBadge
                : styles.stoppedBadge,
            ]}
          >
            <Text style={styles.statusBadgeText}>
              {session.completionStatus === 'completed'
                ? 'CHALLENGE COMPLETED'
                : 'ENDED EARLY'}
            </Text>
          </View>
          <Text style={styles.title}>Final Results</Text>
          {isNewBest ? (
            <Text style={styles.newBestBanner}>NEW PERSONAL BEST!</Text>
          ) : null}
        </View>

        <View style={styles.heroCard}>
          <Text style={styles.heroValue}>{session.blinkCount}</Text>
          <Text style={styles.heroLabel}>TOTAL VALID BLINKS</Text>
          <Text style={styles.comparisonText}>{comparisonText}</Text>
        </View>

        <View style={styles.grid}>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>BLINKS PER MINUTE</Text>
            <Text style={styles.metricValue}>{session.blinksPerMinute}</Text>
            <Text style={styles.metricHint}>Blinks / min (active time)</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>ACTIVE DURATION</Text>
            <Text style={styles.metricValue}>{session.activeDuration}s</Text>
            <Text style={styles.metricHint}>Selected: {session.duration}s</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>PERSONAL BEST</Text>
            <Text style={styles.metricValue}>
              {Math.max(bestScore, session.blinkCount)}
            </Text>
            <Text style={styles.metricHint}>All-time high</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>CAMERA USED</Text>
            <Text style={styles.metricValue}>
              {session.cameraFacing === 'front' ? 'Front' : 'Back'}
            </Text>
            <Text style={styles.metricHint}>On-device ML Kit</Text>
          </View>
        </View>

        {storageError ? (
          <Text style={styles.storageWarning}>{storageError}</Text>
        ) : null}

        <View style={styles.actions}>
          <GameButton
            title="Play Again"
            onPress={() => navigation.replace('Calibration')}
          />
          <View style={styles.secondaryRow}>
            <GameButton
              title="Home"
              variant="secondary"
              onPress={() => navigation.popToTop()}
              style={styles.halfBtn}
            />
            <GameButton
              title="History"
              variant="outline"
              onPress={() => navigation.navigate('History')}
              style={styles.halfBtn}
            />
          </View>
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
    gap: 18,
    paddingBottom: 32,
  },
  header: {
    alignItems: 'center',
    gap: 8,
  },
  statusBadge: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  completedBadge: {
    backgroundColor: appColors.successMuted,
    borderColor: appColors.success,
  },
  stoppedBadge: {
    backgroundColor: appColors.warningMuted,
    borderColor: appColors.warning,
  },
  statusBadgeText: {
    color: appColors.textPrimary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: appColors.textPrimary,
  },
  newBestBanner: {
    color: appColors.primary,
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 1.6,
  },
  heroCard: {
    backgroundColor: appColors.surface,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: appColors.primary,
  },
  heroValue: {
    fontSize: 64,
    fontWeight: '900',
    color: appColors.primary,
    fontVariant: ['tabular-nums'],
  },
  heroLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: appColors.textSecondary,
    letterSpacing: 2,
  },
  comparisonText: {
    marginTop: 10,
    fontSize: 13,
    color: appColors.textPrimary,
    fontWeight: '600',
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
    fontSize: 10,
    fontWeight: '800',
    color: appColors.textSecondary,
    letterSpacing: 1,
  },
  metricValue: {
    fontSize: 26,
    fontWeight: '800',
    color: appColors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  metricHint: {
    fontSize: 11,
    color: appColors.textMuted,
  },
  storageWarning: {
    color: appColors.warning,
    fontSize: 13,
    textAlign: 'center',
  },
  actions: {
    gap: 12,
    marginTop: 4,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 12,
  },
  halfBtn: {
    flex: 1,
  },
});
