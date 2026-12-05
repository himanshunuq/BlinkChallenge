import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { appColors } from '../constants/appColors';
import type { GazeDirection } from '../types';

interface GazeTrackingOverlayProps {
  targetDirection: GazeDirection | null;
  currentDirection: GazeDirection;
}

export const GazeTrackingOverlay: React.FC<GazeTrackingOverlayProps> =
  React.memo(({ targetDirection, currentDirection }) => {
    if (!targetDirection) return null;

    const isMatched = currentDirection === targetDirection;
    const dotColor = isMatched ? appColors.success : appColors.primary;

    const positionStyle =
      targetDirection === 'LEFT'
        ? styles.posLeft
        : targetDirection === 'RIGHT'
          ? styles.posRight
          : targetDirection === 'UP'
            ? styles.posUp
            : targetDirection === 'DOWN'
              ? styles.posDown
              : styles.posCenter;

    return (
      <View pointerEvents="none" style={styles.overlay}>
        <View
          style={[
            styles.targetDot,
            positionStyle,
            { borderColor: dotColor },
          ]}
        >
          <View style={[styles.innerDot, { backgroundColor: dotColor }]} />
          <Text style={styles.targetLabel}>{targetDirection}</Text>
        </View>
      </View>
    );
  });

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  targetDot: {
    position: 'absolute',
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2.5,
    backgroundColor: 'rgba(9, 13, 22, 0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  innerDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  targetLabel: {
    fontSize: 9,
    fontWeight: '900',
    color: appColors.textPrimary,
    letterSpacing: 0.8,
  },
  posCenter: {},
  posLeft: { left: 16 },
  posRight: { right: 16 },
  posUp: { top: 56 },
  posDown: { bottom: 16 },
});
