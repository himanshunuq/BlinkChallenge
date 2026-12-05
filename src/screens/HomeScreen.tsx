import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraSelector } from '../components/CameraSelector';
import { GameButton } from '../components/GameButton';
import { appColors } from '../constants/appColors';
import { GAME_CONFIG, PRESET_DURATIONS_SECONDS } from '../constants/gameConfig';
import { validateDurationSeconds } from '../features/game/scoreCalculator';
import { useGameStore } from '../store/gameStore';
import type { RootStackParamList } from '../types';
import { useResponsiveLayout } from '../utils/responsive';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export const HomeScreen: React.FC<Props> = ({ navigation }) => {
  const layout = useResponsiveLayout();
  const cameraFacing = useGameStore((s) => s.cameraFacing);
  const selectedDuration = useGameStore((s) => s.selectedDuration);
  const bestScore = useGameStore((s) => s.bestScore);
  const lastSession = useGameStore((s) => s.lastSession);
  const setCameraFacing = useGameStore((s) => s.setCameraFacing);
  const setSelectedDuration = useGameStore((s) => s.setSelectedDuration);

  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customInput, setCustomInput] = useState(String(selectedDuration));
  const [customError, setCustomError] = useState<string | null>(null);

  const isPreset = (PRESET_DURATIONS_SECONDS as readonly number[]).includes(
    selectedDuration,
  );

  const handleApplyCustom = () => {
    const parsed = Number(customInput.trim());
    try {
      const valid = validateDurationSeconds(parsed);
      setSelectedDuration(valid);
      setCustomError(null);
      setCustomModalOpen(false);
    } catch (err) {
      setCustomError(
        err instanceof Error
          ? err.message
          : `Enter ${GAME_CONFIG.minCustomDurationSeconds}–${GAME_CONFIG.maxCustomDurationSeconds} seconds.`,
      );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { maxWidth: layout.maxContentWidth, alignSelf: 'center', width: '100%' },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.headerTitleWrap}>
            <Text style={styles.brandKicker}>EYE REFLEX & VISION SUITE</Text>
            <Text style={[styles.title, { fontSize: layout.font(26) }]}>
              Blink Challenge
            </Text>
          </View>
          <View style={styles.topActions}>
            <Pressable
              onPress={() =>
                navigation.navigate('Tutorial', { fromSettings: true })
              }
              style={styles.iconChip}
            >
              <Text style={styles.iconChipText}>Guide</Text>
            </Pressable>
            <Pressable
              onPress={() => navigation.navigate('History')}
              style={styles.iconChip}
            >
              <Text style={styles.iconChipText}>History</Text>
            </Pressable>
            <Pressable
              onPress={() => navigation.navigate('Settings')}
              style={styles.iconChip}
            >
              <Text style={styles.iconChipText}>Settings</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={[styles.statCard, styles.bestCard]}>
            <Text style={styles.statLabel}>PERSONAL BEST</Text>
            <Text style={styles.statValue}>{bestScore}</Text>
            <Text style={styles.statSub}>blinks</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>LAST GAME</Text>
            <Text style={styles.statValue}>
              {lastSession ? lastSession.blinkCount : '--'}
            </Text>
            <Text style={styles.statSub}>
              {lastSession
                ? `${lastSession.blinksPerMinute} BPM · ${lastSession.duration}s`
                : 'No games yet'}
            </Text>
          </View>
        </View>

        <View style={styles.featureGridRow}>
          <Pressable
            onPress={() => navigation.navigate('CameraSetup')}
            style={({ pressed }) => [
              styles.featureCardHalf,
              styles.primaryFeatureCard,
              pressed && styles.featureCardPressed,
            ]}
          >
            <View style={styles.featureHeader}>
              <Text style={styles.blinkBadge}>BLINK GAME</Text>
              <Text style={styles.featureArrow}>→</Text>
            </View>
            <Text style={styles.featureTitle}>Blink Challenge</Text>
            <Text style={styles.featureSubtitle}>
              {selectedDuration}s · {cameraFacing === 'front' ? 'Front' : 'Back'} camera
            </Text>
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate('EyeOpenness')}
            style={({ pressed }) => [
              styles.featureCardHalf,
              pressed && styles.featureCardPressed,
            ]}
          >
            <View style={styles.featureHeader}>
              <Text style={styles.featureBadge}>LIVE SYMMETRY</Text>
              <Text style={styles.featureArrow}>→</Text>
            </View>
            <Text style={styles.featureTitle}>Eye Openness</Text>
            <Text style={styles.featureSubtitle}>
              Compare left & right eye openness live.
            </Text>
          </Pressable>
        </View>

        <View style={styles.featureGridRow}>
          <Pressable
            onPress={() => navigation.navigate('EyeShapeCapture')}
            style={({ pressed }) => [
              styles.featureCardHalf,
              pressed && styles.featureCardPressed,
            ]}
          >
            <View style={styles.featureHeader}>
              <Text style={[styles.featureBadge, styles.shapeBadge]}>
                PHOTO GUIDE
              </Text>
              <Text style={styles.featureArrow}>→</Text>
            </View>
            <Text style={styles.featureTitle}>Eye Shape</Text>
            <Text style={styles.featureSubtitle}>
              Proportions, tilt & what it means.
            </Text>
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate('EyeAnatomy3D')}
            style={({ pressed }) => [
              styles.featureCardHalf,
              styles.anatomyCard,
              pressed && styles.featureCardPressed,
            ]}
          >
            <View style={styles.featureHeader}>
              <Text style={[styles.featureBadge, styles.anatomyBadge]}>
                3D EXPLORER
              </Text>
              <Text style={styles.featureArrow}>→</Text>
            </View>
            <Text style={styles.featureTitle}>3D Eye Anatomy</Text>
            <Text style={styles.featureSubtitle}>
              Rotate, dissect & learn 10 parts.
            </Text>
          </Pressable>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Blink Challenge Setup</Text>
          <CameraSelector value={cameraFacing} onChange={setCameraFacing} />
          <Text style={styles.subSectionLabel}>Duration</Text>
          <View style={styles.durationGrid}>
            {PRESET_DURATIONS_SECONDS.map((seconds) => {
              const active = selectedDuration === seconds;
              return (
                <Pressable
                  key={seconds}
                  onPress={() => setSelectedDuration(seconds)}
                  style={[
                    styles.durationChip,
                    active && styles.durationChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.durationChipText,
                      active && styles.durationChipTextActive,
                    ]}
                  >
                    {seconds}s
                  </Text>
                </Pressable>
              );
            })}
            <Pressable
              onPress={() => {
                setCustomInput(String(selectedDuration));
                setCustomError(null);
                setCustomModalOpen(true);
              }}
              style={[
                styles.durationChip,
                !isPreset && styles.durationChipActive,
              ]}
            >
              <Text
                style={[
                  styles.durationChipText,
                  !isPreset && styles.durationChipTextActive,
                ]}
              >
                {!isPreset ? `${selectedDuration}s` : 'Custom'}
              </Text>
            </Pressable>
          </View>
          <GameButton
            title="Start Blink Challenge"
            onPress={() => navigation.navigate('CameraSetup')}
            style={styles.startButton}
          />
        </View>

        <View style={styles.instructionsCard}>
          <Text style={styles.sectionTitle}>How to Play</Text>
          <Text style={styles.instructionLine}>
            1. Position your face clearly in good lighting inside the camera guide.
          </Text>
          <Text style={styles.instructionLine}>
            2. Wait for the quick eye calibration and 3-second countdown.
          </Text>
          <Text style={styles.instructionLine}>
            3. Blink naturally as many times as you can before time runs out. Do not force uncomfortable rapid blinking.
          </Text>
          <Text style={styles.privacyFooter}>
            100% offline on-device ML processing. No video or face data is ever stored or uploaded. Casual game only.
          </Text>
        </View>
      </ScrollView>

      <Modal
        visible={customModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCustomModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Custom Duration (seconds)</Text>
            <Text style={styles.modalHint}>
              Enter between {GAME_CONFIG.minCustomDurationSeconds} and{' '}
              {GAME_CONFIG.maxCustomDurationSeconds} seconds.
            </Text>
            <TextInput
              style={styles.modalInput}
              keyboardType="number-pad"
              value={customInput}
              onChangeText={(text) => {
                setCustomInput(text);
                setCustomError(null);
              }}
              placeholder="e.g. 45"
              placeholderTextColor={appColors.textMuted}
              maxLength={3}
            />
            {customError ? (
              <Text style={styles.modalError}>{customError}</Text>
            ) : null}
            <View style={styles.modalActions}>
              <GameButton
                title="Cancel"
                variant="outline"
                onPress={() => setCustomModalOpen(false)}
                style={styles.modalBtn}
              />
              <GameButton
                title="Apply"
                onPress={handleApplyCustom}
                style={styles.modalBtn}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: appColors.background,
  },
  scrollContent: {
    padding: 20,
    gap: 16,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  headerTitleWrap: {
    flex: 1,
  },
  brandKicker: {
    fontSize: 10,
    fontWeight: '800',
    color: appColors.primary,
    letterSpacing: 1.4,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: appColors.textPrimary,
    marginTop: 2,
  },
  topActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconChip: {
    backgroundColor: appColors.surfaceElevated,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  iconChipText: {
    color: appColors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: appColors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
  },
  bestCard: {
    borderColor: appColors.primary,
    backgroundColor: 'rgba(0, 229, 255, 0.07)',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: appColors.textSecondary,
    letterSpacing: 1.2,
  },
  statValue: {
    fontSize: 34,
    fontWeight: '900',
    color: appColors.textPrimary,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  statSub: {
    fontSize: 12,
    color: appColors.textSecondary,
    marginTop: 2,
  },
  sectionCard: {
    backgroundColor: appColors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: appColors.textPrimary,
  },
  durationGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  durationChip: {
    minWidth: 64,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: appColors.surfaceElevated,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    alignItems: 'center',
  },
  durationChipActive: {
    backgroundColor: appColors.primaryMuted,
    borderColor: appColors.primary,
  },
  durationChipText: {
    color: appColors.textSecondary,
    fontSize: 14,
    fontWeight: '700',
  },
  durationChipTextActive: {
    color: appColors.primary,
  },
  startButton: {
    marginTop: 4,
  },
  subSectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: appColors.textSecondary,
    marginTop: 2,
  },
  featureGridRow: {
    flexDirection: 'row',
    gap: 12,
  },
  featureCardHalf: {
    flex: 1,
    backgroundColor: appColors.surfaceElevated,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: appColors.secondary,
    gap: 6,
  },
  primaryFeatureCard: {
    borderColor: appColors.primary,
    backgroundColor: 'rgba(45, 212, 191, 0.08)',
  },
  blinkBadge: {
    fontSize: 10,
    fontWeight: '800',
    color: appColors.primary,
    letterSpacing: 1.2,
  },
  featureCard: {
    backgroundColor: appColors.surfaceElevated,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: appColors.secondary,
    gap: 6,
  },
  featureCardPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  featureHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  featureBadge: {
    fontSize: 10,
    fontWeight: '800',
    color: appColors.secondary,
    letterSpacing: 1.4,
  },
  shapeBadge: {
    color: appColors.accentWarm,
  },
  anatomyCard: {
    borderColor: appColors.success,
  },
  anatomyBadge: {
    color: appColors.success,
  },
  featureArrow: {
    fontSize: 18,
    fontWeight: '800',
    color: appColors.primary,
  },
  featureTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: appColors.textPrimary,
  },
  featureSubtitle: {
    fontSize: 13,
    color: appColors.textSecondary,
    lineHeight: 18,
  },
  instructionsCard: {
    backgroundColor: appColors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    gap: 8,
  },
  instructionLine: {
    color: appColors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  privacyFooter: {
    color: appColors.textMuted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 4,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: appColors.overlayDark,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    backgroundColor: appColors.surfaceElevated,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    gap: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: appColors.textPrimary,
  },
  modalHint: {
    fontSize: 13,
    color: appColors.textSecondary,
  },
  modalInput: {
    backgroundColor: appColors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 18,
    fontWeight: '700',
    color: appColors.textPrimary,
  },
  modalError: {
    color: appColors.danger,
    fontSize: 13,
    fontWeight: '600',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  modalBtn: {
    flex: 1,
  },
});
