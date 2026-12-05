import React from 'react';
import { StyleSheet, View } from 'react-native';
import { appColors } from '../constants/appColors';
import type { FaceStatusType } from '../types';
import { useResponsiveLayout } from '../utils/responsive';

interface FaceGuideProps {
  status: FaceStatusType;
  compact?: boolean;
}

export const FaceGuide: React.FC<FaceGuideProps> = React.memo(
  ({ status, compact = false }) => {
    const { width } = useResponsiveLayout();
    const borderColor =
      status === 'faceDetected'
        ? appColors.success
        : status === 'faceNotCentered' || status === 'lowLight'
          ? appColors.warning
          : status === 'detectionUnavailable'
            ? appColors.danger
            : 'rgba(241, 245, 249, 0.45)';

    const ovalWidth = compact
      ? Math.min(156, Math.round(width * 0.40))
      : Math.min(220, Math.round(width * 0.56));
    const ovalHeight = Math.round(ovalWidth * 1.32);

    return (
      <View pointerEvents="none" style={styles.overlay}>
        <View
          style={[
            styles.oval,
            {
              width: ovalWidth,
              height: ovalHeight,
              borderRadius: Math.round(ovalHeight / 2),
              borderColor,
            },
          ]}
        />
      </View>
    );
  },
);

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
  oval: {
    borderWidth: 2.5,
    borderStyle: 'dashed',
  },
});
