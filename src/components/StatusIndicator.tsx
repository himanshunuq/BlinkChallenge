import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { appColors } from '../constants/appColors';
import { getFaceStatusInfo } from '../features/blink/blinkUtils';
import type { FaceStatusType } from '../types';

interface StatusIndicatorProps {
  status: FaceStatusType;
  message?: string;
}

export const StatusIndicator: React.FC<StatusIndicatorProps> = React.memo(
  ({ status, message }) => {
    const info = getFaceStatusInfo(status, message);

    const dotColor =
      info.tone === 'success'
        ? appColors.success
        : info.tone === 'warning'
          ? appColors.warning
          : info.tone === 'danger'
            ? appColors.danger
            : appColors.primary;

    const bgColor =
      info.tone === 'success'
        ? appColors.successMuted
        : info.tone === 'warning'
          ? appColors.warningMuted
          : info.tone === 'danger'
            ? appColors.dangerMuted
            : appColors.surfaceElevated;

    return (
      <View style={[styles.pill, { backgroundColor: bgColor, borderColor: dotColor }]}>
        <View style={[styles.dot, { backgroundColor: dotColor }]} />
        <Text style={styles.text} numberOfLines={2}>
          {info.label}
        </Text>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    gap: 8,
    maxWidth: '92%',
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  text: {
    color: appColors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
