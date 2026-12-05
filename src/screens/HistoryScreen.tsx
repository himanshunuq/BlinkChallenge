import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { Alert, FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GameButton } from '../components/GameButton';
import { appColors } from '../constants/appColors';
import { useGameStore } from '../store/gameStore';
import type { GameSession, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'History'>;

function formatSessionDate(iso: string): string {
  try {
    const date = new Date(iso);
    return date.toLocaleString(undefined, {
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

export const HistoryScreen: React.FC<Props> = ({ navigation }) => {
  const history = useGameStore((s) => s.history);
  const bestScore = useGameStore((s) => s.bestScore);
  const clearAllHistory = useGameStore((s) => s.clearAllHistory);

  const confirmClear = () => {
    Alert.alert(
      'Clear Game History',
      'Delete all saved Blink Challenge sessions and reset your personal best?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: () => {
            clearAllHistory();
          },
        },
      ],
    );
  };

  const renderItem = ({ item }: { item: GameSession }) => {
    const isBest = bestScore > 0 && item.blinkCount === bestScore;
    return (
      <View style={[styles.sessionCard, isBest && styles.bestSessionCard]}>
        <View style={styles.sessionTop}>
          <Text style={styles.sessionDate}>{formatSessionDate(item.date)}</Text>
          {isBest ? <Text style={styles.bestTag}>BEST</Text> : null}
        </View>
        <View style={styles.sessionMetrics}>
          <View>
            <Text style={styles.sessionValue}>{item.blinkCount}</Text>
            <Text style={styles.sessionLabel}>Blinks</Text>
          </View>
          <View>
            <Text style={styles.sessionValue}>{item.blinksPerMinute}</Text>
            <Text style={styles.sessionLabel}>Blinks / min</Text>
          </View>
          <View>
            <Text style={styles.sessionValue}>{item.activeDuration}s</Text>
            <Text style={styles.sessionLabel}>
              {item.duration}s ({item.cameraFacing})
            </Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Game History</Text>
          <Text style={styles.subtitle}>Personal Best: {bestScore} blinks</Text>
        </View>
        <GameButton
          title="Back"
          variant="outline"
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
        />
      </View>

      <FlatList
        data={history}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No Games Recorded Yet</Text>
            <Text style={styles.emptyBody}>
              Complete a blink challenge to see your blink count, pace (blinks per minute), and history here.
            </Text>
          </View>
        }
      />

      {history.length > 0 ? (
        <GameButton
          title="Clear History"
          variant="danger"
          onPress={confirmClear}
        />
      ) : null}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: appColors.background,
    padding: 16,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: appColors.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: appColors.primary,
    fontWeight: '700',
    marginTop: 2,
  },
  backBtn: {
    minHeight: 40,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  listContent: {
    gap: 12,
    paddingBottom: 16,
    flexGrow: 1,
  },
  sessionCard: {
    backgroundColor: appColors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    gap: 12,
  },
  bestSessionCard: {
    borderColor: appColors.primary,
  },
  sessionTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sessionDate: {
    color: appColors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  bestTag: {
    color: appColors.background,
    backgroundColor: appColors.primary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    fontSize: 10,
    fontWeight: '900',
  },
  sessionMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sessionValue: {
    fontSize: 22,
    fontWeight: '800',
    color: appColors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  sessionLabel: {
    fontSize: 11,
    color: appColors.textMuted,
    marginTop: 2,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: appColors.textPrimary,
  },
  emptyBody: {
    fontSize: 14,
    color: appColors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
});
