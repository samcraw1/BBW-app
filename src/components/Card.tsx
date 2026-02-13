import React from 'react';
import { View, ViewStyle } from 'react-native';
import { useThemeStore } from '../store';
import { BorderRadius, Spacing, Shadows } from '../constants';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  variant?: 'elevated' | 'outlined' | 'filled';
}

export function Card({ children, style, variant = 'elevated' }: CardProps) {
  const { theme } = useThemeStore();
  const { colors } = theme;

  const getCardStyle = (): ViewStyle => {
    switch (variant) {
      case 'outlined':
        return {
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
        };
      case 'filled':
        return {
          backgroundColor: colors.surfaceSecondary,
        };
      default:
        return {
          backgroundColor: colors.surface,
          ...Shadows.md,
        };
    }
  };

  return (
    <View
      style={[
        {
          borderRadius: BorderRadius.lg,
          padding: Spacing.md,
        },
        getCardStyle(),
        style,
      ]}
    >
      {children}
    </View>
  );
}
