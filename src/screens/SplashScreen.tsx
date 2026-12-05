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

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

export const SplashScreen: React.FC<Props> = ({ navigation }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.88)).current;

  const loadSettings = useSettingsStore((s) => s.loadSettings);
  const hydrateData = useGameStore((s) => s.hydrateData);
  const setCameraFacing = useGameStore((s) => s.setCameraFacing);
  const setSelectedDuration = useGameStore((s) => s.setSelectedDuration);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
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
          navigation.replace('Home');
        }
      }, 950);
    };

    init();

    return () => {
      isMounted = false;
      if (navTimer) {
        clearTimeout(navTimer);
      }
    };
  }, [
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
          <View style={styles.eyeOuter}>
            <View style={styles.eyeIris} />
          </View>
        </View>
        <Text style={styles.title}>BLINK CHALLENGE</Text>
        <Text style={styles.subtitle}>On-Device AI Reflex Game</Text>
      </Animated.View>

      <View style={styles.footer}>
        <ActivityIndicator size="small" color={appColors.primary} />
        <Text style={styles.loadingText}>Initializing offline ML engine...</Text>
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
    marginBottom: 24,
  },
  eyeOuter: {
    width: 64,
    height: 36,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: appColors.textPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyeIris: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: appColors.primary,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: appColors.textPrimary,
    letterSpacing: 2.5,
  },
  subtitle: {
    fontSize: 14,
    color: appColors.textSecondary,
    marginTop: 8,
    letterSpacing: 0.6,
  },
  footer: {
    position: 'absolute',
    bottom: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    color: appColors.textMuted,
    fontSize: 13,
  },
});
