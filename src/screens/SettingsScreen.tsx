import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraSelector } from '../components/CameraSelector';
import { GameButton } from '../components/GameButton';
import { appColors } from '../constants/appColors';
import { GAME_CONFIG, PRESET_DURATIONS_SECONDS } from '../constants/gameConfig';
import { useGameStore } from '../store/gameStore';
import { useSettingsStore } from '../store/settingsStore';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

export const SettingsScreen: React.FC<Props> = ({ navigation }) => {
  const preferredCamera = useSettingsStore((s) => s.preferredCamera);
  const preferredDuration = useSettingsStore((s) => s.preferredDuration);
  const soundEnabled = useSettingsStore((s) => s.soundEnabled);
  const hapticsEnabled = useSettingsStore((s) => s.hapticsEnabled);
  const setPreferredCamera = useSettingsStore((s) => s.setPreferredCamera);
  const setPreferredDuration = useSettingsStore((s) => s.setPreferredDuration);
  const setSoundEnabled = useSettingsStore((s) => s.setSoundEnabled);
  const setHapticsEnabled = useSettingsStore((s) => s.setHapticsEnabled);

  const setCameraFacing = useGameStore((s) => s.setCameraFacing);
  const setSelectedDuration = useGameStore((s) => s.setSelectedDuration);
  const clearAllHistory = useGameStore((s) => s.clearAllHistory);

  const handleCameraChange = async (facing: 'front' | 'back') => {
    await setPreferredCamera(facing);
    setCameraFacing(facing);
  };

  const handleDurationChange = async (seconds: number) => {
    await setPreferredDuration(seconds);
    setSelectedDuration(seconds);
  };

  const handleClearHistory = () => {
    Alert.alert(
      'Clear Game History',
      'Remove all saved game sessions and reset personal best?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear History',
          style: 'destructive',
          onPress: () => {
            clearAllHistory();
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Settings</Text>
          <GameButton
            title="Done"
            variant="outline"
            onPress={() => navigation.goBack()}
            style={styles.doneBtn}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Default Camera</Text>
          <CameraSelector
            value={preferredCamera}
            onChange={handleCameraChange}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Default Timer</Text>
          <View style={styles.durationRow}>
            {PRESET_DURATIONS_SECONDS.map((sec) => {
              const active = preferredDuration === sec;
              return (
                <Pressable
                  key={sec}
                  onPress={() => handleDurationChange(sec)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text
                    style={[styles.chipText, active && styles.chipTextActive]}
                  >
                    {sec}s
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Feedback</Text>
          <View style={styles.switchRow}>
            <View style={styles.switchMeta}>
              <Text style={styles.switchLabel}>Sound Effects</Text>
              <Text style={styles.switchHint}>
                Audio cues for blinks, countdown, and finish
              </Text>
            </View>
            <Switch
              value={soundEnabled}
              onValueChange={setSoundEnabled}
              trackColor={{
                false: appColors.surfaceBorder,
                true: appColors.primary,
              }}
              thumbColor={appColors.textPrimary}
            />
          </View>
          <View style={styles.divider} />
          <View style={styles.switchRow}>
            <View style={styles.switchMeta}>
              <Text style={styles.switchLabel}>Haptic Feedback</Text>
              <Text style={styles.switchHint}>
                Subtle vibration when a valid blink is counted
              </Text>
            </View>
            <Switch
              value={hapticsEnabled}
              onValueChange={setHapticsEnabled}
              trackColor={{
                false: appColors.surfaceBorder,
                true: appColors.primary,
              }}
              thumbColor={appColors.textPrimary}
            />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Instructions</Text>
          <Text style={styles.bodyText}>
            Center your face in even lighting, wait for eye calibration to complete, and blink naturally during the timer. Single-eye winks and prolonged eye closures are ignored so every point reflects a complete natural blink.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Privacy & Safety</Text>
          <Text style={styles.bodyText}>
            Camera frames are processed strictly on your device using Android CameraX and Google ML Kit. Blink Challenge never captures, saves, or uploads photos, videos, or facial biometric data, and works completely offline.
          </Text>
          <Text style={styles.bodyText}>
            Blink Challenge is a casual reflex game, not a medical or eye-health diagnostic tool. Avoid forcing uncomfortable or rapid blinking.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>About Blink Challenge</Text>
          <Text style={styles.bodyText}>
            Version {GAME_CONFIG.appVersion} · React Native + Kotlin + CameraX + On-Device ML Kit
          </Text>
          <GameButton
            title="Open Quick Tutorial"
            variant="secondary"
            onPress={() =>
              navigation.navigate('Tutorial', { fromSettings: true })
            }
          />
          <GameButton
            title="Clear Game History"
            variant="danger"
            onPress={handleClearHistory}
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: appColors.textPrimary,
  },
  doneBtn: {
    minHeight: 40,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  card: {
    backgroundColor: appColors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    gap: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: appColors.textPrimary,
  },
  durationRow: {
    flexDirection: 'row',
    gap: 10,
  },
  chip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: appColors.surfaceElevated,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    alignItems: 'center',
  },
  chipActive: {
    backgroundColor: appColors.primaryMuted,
    borderColor: appColors.primary,
  },
  chipText: {
    color: appColors.textSecondary,
    fontWeight: '700',
    fontSize: 14,
  },
  chipTextActive: {
    color: appColors.primary,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  switchMeta: {
    flex: 1,
    gap: 2,
  },
  switchLabel: {
    color: appColors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  switchHint: {
    color: appColors.textSecondary,
    fontSize: 12,
  },
  divider: {
    height: 1,
    backgroundColor: appColors.surfaceBorder,
  },
  bodyText: {
    color: appColors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
});
