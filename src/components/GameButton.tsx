import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type ViewStyle,
} from 'react-native';
import { appColors } from '../constants/appColors';
import { moderateScale, scale, verticalScale } from '../utils/responsive';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'outline';

interface GameButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
}

export const GameButton: React.FC<GameButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  style,
}) => {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        isDisabled && styles.disabled,
        pressed && !isDisabled && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === 'primary' ? appColors.background : appColors.textPrimary}
        />
      ) : (
        <Text
          style={[
            styles.text,
            variant === 'primary' && styles.primaryText,
            variant === 'outline' && styles.outlineText,
          ]}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    minHeight: verticalScale(46),
    borderRadius: scale(14),
    paddingHorizontal: scale(18),
    paddingVertical: verticalScale(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: appColors.primary,
  },
  secondary: {
    backgroundColor: appColors.surfaceElevated,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
  },
  danger: {
    backgroundColor: appColors.danger,
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: appColors.surfaceBorder,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.9,
  },
  text: {
    fontSize: moderateScale(15, 0.35),
    fontWeight: '700',
    color: appColors.textPrimary,
    letterSpacing: 0.4,
  },
  primaryText: {
    color: appColors.background,
    fontWeight: '800',
  },
  outlineText: {
    color: appColors.textSecondary,
  },
});
