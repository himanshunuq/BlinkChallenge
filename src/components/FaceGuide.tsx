import React from 'react';
import { StyleSheet, View } from 'react-native';
import { appColors } from '../constants/appColors';
import type { FaceStatusType } from '../types';

interface FaceGuideProps {
  status: FaceStatusType;
}

export const FaceGuide: React.FC<FaceGuideProps> = React.memo(({ status }) => {
  const borderColor =
    status === 'faceDetected'
      ? appColors.success
      : status === 'faceNotCentered' || status === 'lowLight'
        ? appColors.warning
        : status === 'detectionUnavailable'
          ? appColors.danger
          : 'rgba(248, 250, 252, 0.45)';

  return (
    <View pointerEvents="none" style={styles.overlay}>
      <View style={[styles.oval, { borderColor }]} />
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
  oval: {
    width: 220,
    height: 290,
    borderRadius: 145,
    borderWidth: 2.5,
    borderStyle: 'dashed',
  },
});
