import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { appColors } from '../constants/appColors';
import type { CameraFacing } from '../types';

interface CameraSelectorProps {
  value: CameraFacing;
  onChange: (facing: CameraFacing) => void;
  disabled?: boolean;
}

export const CameraSelector: React.FC<CameraSelectorProps> = ({
  value,
  onChange,
  disabled = false,
}) => {
  return (
    <View style={styles.container}>
      {(['front', 'back'] as const).map((option) => {
        const active = value === option;
        return (
          <Pressable
            key={option}
            disabled={disabled}
            onPress={() => onChange(option)}
            style={[
              styles.option,
              active && styles.activeOption,
              disabled && styles.disabledOption,
            ]}
          >
            <Text style={[styles.label, active && styles.activeLabel]}>
              {option === 'front' ? 'Front Camera' : 'Back Camera'}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: appColors.surface,
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
  },
  option: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeOption: {
    backgroundColor: appColors.primaryMuted,
    borderWidth: 1,
    borderColor: appColors.primary,
  },
  disabledOption: {
    opacity: 0.6,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: appColors.textSecondary,
  },
  activeLabel: {
    color: appColors.primary,
    fontWeight: '700',
  },
});
