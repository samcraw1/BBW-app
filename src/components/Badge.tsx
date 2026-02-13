import React from 'react';
import { View, Text, ViewStyle } from 'react-native';
import { useThemeStore } from '../store';
import { BorderRadius, Spacing, Typography } from '../constants';

interface BadgeProps {
  label: string;
  variant?: 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'premium';
  size?: 'sm' | 'md';
  style?: ViewStyle;
}

export function Badge({ label, variant = 'primary', size = 'md', style }: BadgeProps) {
  const { theme } = useThemeStore();
  const { colors } = theme;

  const getColor = () => {
    switch (variant) {
      case 'secondary':
        return { bg: colors.surfaceSecondary, text: colors.textSecondary };
      case 'success':
        return { bg: colors.success + '20', text: colors.success };
      case 'warning':
        return { bg: colors.warning + '20', text: colors.warning };
      case 'error':
        return { bg: colors.error + '20', text: colors.error };
      case 'premium':
        return { bg: colors.premium + '20', text: colors.premium };
      default:
        return { bg: colors.primary + '20', text: colors.primary };
    }
  };

  const colorPair = getColor();

  return (
    <View
      style={[
        {
          backgroundColor: colorPair.bg,
          borderRadius: BorderRadius.full,
          paddingHorizontal: size === 'sm' ? Spacing.sm : Spacing.sm + 4,
          paddingVertical: size === 'sm' ? 2 : Spacing.xs,
          alignSelf: 'flex-start',
        },
        style,
      ]}
    >
      <Text
        style={[
          size === 'sm' ? Typography.caption : Typography.labelSmall,
          { color: colorPair.text },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}
