import React from 'react';
import { View, Image, Text, StyleSheet } from 'react-native';
import { useThemeStore } from '../store';
import { BorderRadius } from '../constants';
import { getInitials } from '../utils/helpers';

interface AvatarProps {
  uri?: string;
  name?: string;
  size?: number;
  showBorder?: boolean;
  isPremium?: boolean;
}

export function Avatar({
  uri,
  name = '',
  size = 48,
  showBorder = false,
  isPremium = false,
}: AvatarProps) {
  const { theme } = useThemeStore();
  const { colors } = theme;

  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          overflow: 'hidden',
          backgroundColor: colors.surfaceSecondary,
          alignItems: 'center',
          justifyContent: 'center',
        },
        showBorder && {
          borderWidth: 2,
          borderColor: isPremium ? colors.premium : colors.primary,
        },
      ]}
    >
      {uri ? (
        <Image
          source={{ uri }}
          style={{ width: size, height: size }}
          resizeMode="cover"
        />
      ) : (
        <Text
          style={{
            fontSize: size * 0.35,
            fontWeight: '600',
            color: colors.textSecondary,
          }}
        >
          {getInitials(name)}
        </Text>
      )}
    </View>
  );
}
