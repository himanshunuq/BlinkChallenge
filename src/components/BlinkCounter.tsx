import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { appColors } from '../constants/appColors';

interface BlinkCounterProps {
  count: number;
  label?: string;
  compact?: boolean;
}

export const BlinkCounter: React.FC<BlinkCounterProps> = React.memo(
  ({ count, label = 'BLINKS', compact = false }) => {
    const scaleAnim = useRef(new Animated.Value(1)).current;
    const prevCountRef = useRef(count);

    useEffect(() => {
      if (count > prevCountRef.current) {
        scaleAnim.setValue(1.18);
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 5,
          tension: 180,
          useNativeDriver: true,
        }).start();
      }
      prevCountRef.current = count;
    }, [count, scaleAnim]);

    return (
      <View style={[styles.container, compact && styles.compactContainer]}>
        <Animated.Text
          style={[
            styles.countText,
            compact && styles.compactCountText,
            { transform: [{ scale: scaleAnim }] },
          ]}
        >
          {count}
        </Animated.Text>
        <Text style={styles.labelText}>{label}</Text>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 20,
    borderRadius: 18,
    backgroundColor: appColors.overlayGlass,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
  },
  compactContainer: {
    paddingVertical: 4,
    paddingHorizontal: 14,
  },
  countText: {
    fontSize: 44,
    fontWeight: '800',
    color: appColors.primary,
    fontVariant: ['tabular-nums'],
    letterSpacing: 1,
  },
  compactCountText: {
    fontSize: 32,
  },
  labelText: {
    fontSize: 12,
    fontWeight: '700',
    color: appColors.textSecondary,
    letterSpacing: 2,
    marginTop: -2,
  },
});
