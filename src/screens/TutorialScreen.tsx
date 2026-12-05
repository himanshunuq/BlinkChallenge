import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GameButton } from '../components/GameButton';
import { appColors } from '../constants/appColors';
import {
  triggerBlinkFeedback,
  triggerGameCompleteFeedback,
} from '../services/feedbackService';
import { useSettingsStore } from '../store/settingsStore';
import type { RootStackParamList } from '../types';
import { useResponsiveLayout } from '../utils/responsive';

type Props = NativeStackScreenProps<RootStackParamList, 'Tutorial'>;

interface TutorialSlide {
  badge: string;
  title: string;
  description: string;
  tip: string;
  accent: string;
}

const SLIDES: readonly TutorialSlide[] = [
  {
    badge: '1 OF 4 · BLINK CHALLENGE',
    title: 'Count Natural Blinks in Real Time',
    description:
      'Pick a timer (15s, 30s, 60s, or custom) and blink naturally as many times as you can. Only complete bilateral blinks are counted—single-eye winks and long closures are ignored.',
    tip: 'Keep your face centered in even front light for the smoothest tracking.',
    accent: appColors.primary,
  },
  {
    badge: '2 OF 4 · EYE OPENNESS',
    title: 'Compare Left & Right Eye Openness',
    description:
      'View a live 0–100 openness index for each eye, check left-right symmetry, and run a 3-step guided calibration for your natural baseline and comfortable maximum.',
    tip: 'Open both eyes comfortably without straining during Step 3.',
    accent: appColors.secondary,
  },
  {
    badge: '3 OF 4 · EYE SHAPE & GAZE',
    title: 'Analyze Proportions & Track Gaze',
    description:
      'Capture a neutral front-facing photo to observe eye proportions and canthal tilt across 8 reference categories, or calibrate 5-point Eye Gaze Tracking to follow live directional targets.',
    tip: 'Hold your head steady and move only your eyes during gaze calibration.',
    accent: appColors.accentWarm,
  },
  {
    badge: '4 OF 4 · PRIVACY & SOUND',
    title: '100% On-Device & Offline',
    description:
      'All camera processing happens privately on your Android phone. No photos or videos are uploaded, and your session scores stay local unless you choose to clear them.',
    tip: 'Tap "Test Sound Effects" below to preview the arcade audio cues.',
    accent: appColors.success,
  },
];

export const TutorialScreen: React.FC<Props> = ({ navigation, route }) => {
  const layout = useResponsiveLayout();
  const [stepIndex, setStepIndex] = useState(0);
  const setHasSeenTutorial = useSettingsStore((s) => s.setHasSeenTutorial);
  const soundEnabled = useSettingsStore((s) => s.soundEnabled);
  const hapticsEnabled = useSettingsStore((s) => s.hapticsEnabled);

  const fromSettings = route.params?.fromSettings ?? false;
  const slide = SLIDES[stepIndex];
  const isLast = stepIndex === SLIDES.length - 1;

  const finishTutorial = async () => {
    await setHasSeenTutorial(true);
    if (fromSettings) {
      navigation.goBack();
    } else {
      navigation.replace('Home');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topRow}>
        <Text style={styles.headerBrand}>Quick Guide</Text>
        <GameButton
          title={fromSettings ? 'Close' : 'Skip'}
          variant="outline"
          onPress={finishTutorial}
          style={styles.skipBtn}
        />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { maxWidth: layout.maxContentWidth, alignSelf: 'center', width: '100%' },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.card, { borderColor: slide.accent }]}>
          <Text style={[styles.badge, { color: slide.accent }]}>
            {slide.badge}
          </Text>
          <Text style={[styles.title, { fontSize: layout.font(24) }]}>
            {slide.title}
          </Text>
          <Text style={[styles.description, { fontSize: layout.font(15) }]}>
            {slide.description}
          </Text>

          <View style={styles.tipBox}>
            <Text style={styles.tipLabel}>TIP</Text>
            <Text style={styles.tipText}>{slide.tip}</Text>
          </View>

          {isLast ? (
            <View style={styles.soundTestRow}>
              <GameButton
                title="Test Blink Sound"
                variant="secondary"
                onPress={() =>
                  triggerBlinkFeedback({ soundEnabled, hapticsEnabled })
                }
                style={styles.halfBtn}
              />
              <GameButton
                title="Test Finish Fanfare"
                variant="secondary"
                onPress={() =>
                  triggerGameCompleteFeedback({ soundEnabled, hapticsEnabled })
                }
                style={styles.halfBtn}
              />
            </View>
          ) : null}
        </View>

        <View style={styles.dotsRow}>
          {SLIDES.map((s, idx) => (
            <View
              key={s.badge}
              style={[
                styles.dot,
                idx === stepIndex && [
                  styles.dotActive,
                  { backgroundColor: slide.accent },
                ],
              ]}
            />
          ))}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {stepIndex > 0 ? (
          <GameButton
            title="Previous"
            variant="outline"
            onPress={() => setStepIndex((i) => i - 1)}
            style={styles.halfBtn}
          />
        ) : null}
        <GameButton
          title={isLast ? 'Get Started' : 'Next'}
          onPress={() => {
            if (isLast) {
              finishTutorial();
            } else {
              setStepIndex((i) => i + 1);
            }
          }}
          style={styles.nextBtn}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: appColors.background,
    padding: 20,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerBrand: {
    color: appColors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  skipBtn: {
    minHeight: 36,
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: 22,
    paddingVertical: 16,
  },
  card: {
    backgroundColor: appColors.surface,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1.5,
    gap: 14,
  },
  badge: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  title: {
    fontWeight: '900',
    color: appColors.textPrimary,
    lineHeight: 30,
  },
  description: {
    color: appColors.textSecondary,
    lineHeight: 22,
  },
  tipBox: {
    backgroundColor: appColors.surfaceElevated,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    gap: 4,
  },
  tipLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: appColors.primary,
    letterSpacing: 1.2,
  },
  tipText: {
    fontSize: 13,
    color: appColors.textPrimary,
    lineHeight: 19,
  },
  soundTestRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: appColors.surfaceBorder,
  },
  dotActive: {
    width: 24,
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
  },
  halfBtn: {
    flex: 1,
  },
  nextBtn: {
    flex: 2,
  },
});
