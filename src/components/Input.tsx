import React, { useState } from 'react';
import {
  View,
  TextInput,
  Text,
  StyleSheet,
  TextInputProps,
  ViewStyle,
} from 'react-native';
import { useThemeStore } from '../store';
import { BorderRadius, Spacing, Typography } from '../constants';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  containerStyle?: ViewStyle;
}

export function Input({ label, error, containerStyle, ...props }: InputProps) {
  const { theme } = useThemeStore();
  const { colors } = theme;
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={containerStyle}>
      {label && (
        <Text
          style={[
            Typography.labelMedium,
            { color: colors.textSecondary, marginBottom: Spacing.xs },
          ]}
        >
          {label}
        </Text>
      )}
      <TextInput
        style={[
          {
            backgroundColor: colors.surfaceSecondary,
            borderRadius: BorderRadius.md,
            paddingHorizontal: Spacing.md,
            paddingVertical: Spacing.sm + 4,
            fontSize: 16,
            color: colors.text,
            borderWidth: 1.5,
            borderColor: error
              ? colors.error
              : isFocused
              ? colors.primary
              : 'transparent',
          },
        ]}
        placeholderTextColor={colors.textTertiary}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        {...props}
      />
      {error && (
        <Text
          style={[
            Typography.bodySmall,
            { color: colors.error, marginTop: Spacing.xs },
          ]}
        >
          {error}
        </Text>
      )}
    </View>
  );
}
