import React from 'react';
import { View, ViewStyle } from 'react-native';
import { useThemeStore } from '../store';
import { BorderRadius } from '../constants';

interface ProgressBarProps {
  progress: number; // 0 to 1
  height?: number;
  style?: ViewStyle;
}

export function ProgressBar({ progress, height = 4, style }: ProgressBarProps) {
  const { theme } = useThemeStore();
  const { colors } = theme;

  return (
    <View
      style={[
        {
          height,
          backgroundColor: colors.borderLight,
          borderRadius: BorderRadius.full,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      <View
        style={{
          height: '100%',
          width: `${Math.min(Math.max(progress, 0), 1) * 100}%`,
          backgroundColor: colors.primary,
          borderRadius: BorderRadius.full,
        }}
      />
    </View>
  );
}
