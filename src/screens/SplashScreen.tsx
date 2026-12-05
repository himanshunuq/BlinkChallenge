import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { appColors } from '../constants/appColors';
import { useGameStore } from '../store/gameStore';
import { useSettingsStore } from '../store/settingsStore';
import type { RootStackParamList } from '../types';
import { useResponsiveLayout } from '../utils/responsive';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

export const SplashScreen: React.FC<Props> = ({ navigation }) => {
  const layout = useResponsiveLayout();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const blinkScaleY = useRef(new Animated.Value(1)).current;

  const loadSettings = useSettingsStore((s) => s.loadSettings);
  const hydrateData = useGameStore((s) => s.hydrateData);
  const setCameraFacing = useGameStore((s) => s.setCameraFacing);
  const setSelectedDuration = useGameStore((s) => s.setSelectedDuration);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();

    Animated.sequence([
      Animated.delay(250),
      Animated.timing(blinkScaleY, {
        toValue: 0.12,
        duration: 90,
        useNativeDriver: true,
      }),
      Animated.timing(blinkScaleY, {
        toValue: 1,
        duration: 120,
        useNativeDriver: true,
      }),
    ]).start();

    let isMounted = true;
    let navTimer: ReturnType<typeof setTimeout> | undefined;
    const init = async () => {
      await Promise.all([loadSettings(), hydrateData()]);
      const settings = useSettingsStore.getState();
      setCameraFacing(settings.preferredCamera);
      setSelectedDuration(settings.preferredDuration);

      navTimer = setTimeout(() => {
        if (isMounted) {
          if (!settings.hasSeenTutorial) {
            navigation.replace('Tutorial');
          } else {
            navigation.replace('Home');
          }
        }
      }, 650);
    };

    init();

    return () => {
      isMounted = false;
      if (navTimer) {
        clearTimeout(navTimer);
      }
    };
  }, [
    blinkScaleY,
    fadeAnim,
    hydrateData,
    loadSettings,
    navigation,
    scaleAnim,
    setCameraFacing,
    setSelectedDuration,
  ]);

  return (
    <SafeAreaView style={styles.container}>
      <Animated.View
        style={[
          styles.brandBlock,
          { opacity: fadeAnim, transform: [{ scale: scaleAnim }] },
        ]}
      >
        <View style={styles.logoRing}>
          <Animated.View
            style={[styles.eyeOuter, { transform: [{ scaleY: blinkScaleY }] }]}
          >
            <View style={styles.eyeIris}>
              <View style={styles.eyePupil} />
            </View>
          </Animated.View>
        </View>

        <Text style={[styles.title, { fontSize: layout.font(28) }]}>
          Blink Challenge
        </Text>
        <Text style={[styles.subtitle, { fontSize: layout.font(14) }]}>
          Eye Reflex & Vision Suite
        </Text>

        <View style={styles.pillRow}>
          {['Blink Game', 'Openness', 'Eye Shape', 'Gaze'].map((item) => (
            <View key={item} style={styles.featurePill}>
              <Text style={styles.featurePillText}>{item}</Text>
            </View>
          ))}
        </View>
      </Animated.View>

      <View style={styles.footer}>
        <ActivityIndicator size="small" color={appColors.primary} />
        <Text style={styles.loadingText}>
          100% On-Device · Offline Ready
        </Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: appColors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  brandBlock: {
    alignItems: 'center',
    gap: 10,
  },
  logoRing: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: appColors.primaryMuted,
    borderWidth: 2,
    borderColor: appColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  eyeOuter: {
    width: 66,
    height: 36,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: appColors.textPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: appColors.surface,
  },
  eyeIris: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: appColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyePupil: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: appColors.background,
  },
  title: {
    fontWeight: '900',
    color: appColors.textPrimary,
    letterSpacing: 0.6,
  },
  subtitle: {
    color: appColors.textSecondary,
    fontWeight: '600',
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 10,
  },
  featurePill: {
    backgroundColor: appColors.surface,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  featurePillText: {
    color: appColors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  footer: {
    position: 'absolute',
    bottom: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    color: appColors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
});
