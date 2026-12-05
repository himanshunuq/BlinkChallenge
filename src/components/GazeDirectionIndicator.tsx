import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { appColors } from '../constants/appColors';
import type { GazeDirection } from '../types';

interface GazeDirectionIndicatorProps {
  direction: GazeDirection;
  targetDirection?: GazeDirection | null;
}

const DIRECTION_ARROWS: Record<GazeDirection, string> = {
  CENTER: '●',
  LEFT: '←',
  RIGHT: '→',
  UP: '↑',
  DOWN: '↓',
  UNKNOWN: '?',
};

export const GazeDirectionIndicator: React.FC<GazeDirectionIndicatorProps> =
  React.memo(({ direction, targetDirection }) => {
    const isUnknown = direction === 'UNKNOWN';
    const isHit = Boolean(targetDirection && direction === targetDirection);

    return (
      <View
        style={[
          styles.container,
          isUnknown && styles.unknownContainer,
          isHit && styles.hitContainer,
        ]}
      >
        <Text style={styles.kicker}>CURRENT DIRECTION</Text>
        <View style={styles.row}>
          <Text style={[styles.arrow, isUnknown && styles.unknownText]}>
            {DIRECTION_ARROWS[direction]}
          </Text>
          <Text style={[styles.label, isUnknown && styles.unknownText]}>
            {direction === 'UNKNOWN' ? 'TRACKING LOST' : direction}
          </Text>
        </View>
        {targetDirection ? (
          <Text style={[styles.targetText, isHit && styles.hitText]}>
            Target: {targetDirection} {isHit ? '· MATCH' : ''}
          </Text>
        ) : null}
      </View>
    );
  });

const styles = StyleSheet.create({
  container: {
    backgroundColor: appColors.overlayGlass,
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderWidth: 1.5,
    borderColor: appColors.primary,
    alignItems: 'center',
    gap: 2,
  },
  unknownContainer: {
    borderColor: appColors.warning,
  },
  hitContainer: {
    borderColor: appColors.success,
  },
  kicker: {
    fontSize: 10,
    fontWeight: '800',
    color: appColors.textSecondary,
    letterSpacing: 1.4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  arrow: {
    fontSize: 24,
    fontWeight: '900',
    color: appColors.primary,
  },
  label: {
    fontSize: 22,
    fontWeight: '900',
    color: appColors.textPrimary,
    letterSpacing: 1,
  },
  unknownText: {
    color: appColors.warning,
  },
  targetText: {
    fontSize: 12,
    fontWeight: '700',
    color: appColors.textSecondary,
  },
  hitText: {
    color: appColors.success,
  },
});
