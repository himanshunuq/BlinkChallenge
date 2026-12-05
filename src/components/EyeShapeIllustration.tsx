import React from 'react';
import { StyleSheet, View } from 'react-native';
import { appColors } from '../constants/appColors';
import type { EyeShapeKey } from '../features/eyeshape/eyeShapeCatalog';

interface EyeShapeIllustrationProps {
  shapeKey: EyeShapeKey;
  highlighted?: boolean;
}

export const EyeShapeIllustration: React.FC<EyeShapeIllustrationProps> =
  React.memo(({ shapeKey, highlighted = false }) => {
    const isRound = shapeKey === 'round' || shapeKey === 'protruding';
    const isUpturned = shapeKey === 'upturned';
    const isDownturned = shapeKey === 'downturned';
    const isHooded = shapeKey === 'hooded';
    const isMonolid = shapeKey === 'monolid';
    const isDeepSet = shapeKey === 'deep_set';

    const rotation = isUpturned ? '-10deg' : isDownturned ? '10deg' : '0deg';
    const eyeHeight = isRound ? 28 : 20;
    const borderColor = highlighted ? appColors.primary : appColors.textPrimary;

    return (
      <View style={styles.box}>
        {/* Brow / depth shadow for deep-set */}
        {isDeepSet ? <View style={styles.deepSetBrow} /> : null}

        {/* Crease / hood line */}
        {!isMonolid ? (
          <View
            style={[
              styles.creaseLine,
              isHooded && styles.hoodedCrease,
              { transform: [{ rotate: rotation }] },
            ]}
          />
        ) : null}

        {/* Eye contour */}
        <View
          style={[
            styles.eyeOutline,
            {
              height: eyeHeight,
              borderRadius: eyeHeight / 2,
              borderColor,
              transform: [{ rotate: rotation }],
            },
          ]}
        >
          <View
            style={[
              styles.iris,
              isRound && styles.roundIris,
              { backgroundColor: highlighted ? appColors.primary : appColors.secondary },
            ]}
          />
        </View>
      </View>
    );
  });

const styles = StyleSheet.create({
  box: {
    width: 68,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  deepSetBrow: {
    position: 'absolute',
    top: 4,
    width: 52,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(148, 163, 184, 0.3)',
  },
  creaseLine: {
    position: 'absolute',
    top: 7,
    width: 44,
    height: 6,
    borderTopWidth: 1.5,
    borderTopColor: appColors.textSecondary,
    borderRadius: 12,
  },
  hoodedCrease: {
    top: 12,
    width: 50,
    borderTopWidth: 2,
    borderTopColor: appColors.warning,
  },
  eyeOutline: {
    width: 50,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
  },
  iris: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  roundIris: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
});
