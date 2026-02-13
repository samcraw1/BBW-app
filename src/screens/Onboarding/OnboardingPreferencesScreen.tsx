import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button, Input, ProgressBar } from '../../components';
import { useThemeStore } from '../../store';
import { Spacing, Typography, DEFAULT_MIN_AGE, DEFAULT_MAX_AGE, DEFAULT_MAX_DISTANCE, MIN_AGE, MAX_AGE, MAX_DISTANCE } from '../../constants';

export function OnboardingPreferencesScreen({ navigation, route }: any) {
  const { theme } = useThemeStore();
  const { colors } = theme;
  const [minAge, setMinAge] = useState(String(DEFAULT_MIN_AGE));
  const [maxAge, setMaxAge] = useState(String(DEFAULT_MAX_AGE));
  const [maxDistance, setMaxDistance] = useState(String(DEFAULT_MAX_DISTANCE));

  const clamp = (val: string, min: number, max: number) => {
    const num = parseInt(val, 10);
    if (isNaN(num)) return '';
    return String(Math.min(Math.max(num, min), max));
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ProgressBar progress={9 / 10} style={styles.progress} />
      <View style={styles.header}>
        <Button title="" onPress={() => navigation.goBack()} variant="ghost" icon={<Ionicons name="arrow-back" size={24} color={colors.text} />} />
      </View>
      <View style={styles.content}>
        <Text style={[Typography.displayMedium, { color: colors.text }]}>Your preferences</Text>
        <Text style={[Typography.bodyLarge, { color: colors.textSecondary, marginTop: Spacing.sm }]}>
          You can always change these later
        </Text>

        <Text style={[Typography.headlineSmall, { color: colors.text, marginTop: Spacing.xl }]}>Age Range</Text>
        <View style={styles.row}>
          <Input
            label="Min"
            placeholder="18"
            value={minAge}
            onChangeText={setMinAge}
            onBlur={() => setMinAge(clamp(minAge, MIN_AGE, MAX_AGE))}
            keyboardType="number-pad"
            containerStyle={{ flex: 1 }}
          />
          <Text style={[Typography.headlineLarge, { color: colors.textTertiary, marginHorizontal: Spacing.sm, marginTop: 24 }]}>–</Text>
          <Input
            label="Max"
            placeholder="55"
            value={maxAge}
            onChangeText={setMaxAge}
            onBlur={() => setMaxAge(clamp(maxAge, parseInt(minAge) || MIN_AGE, MAX_AGE))}
            keyboardType="number-pad"
            containerStyle={{ flex: 1 }}
          />
        </View>

        <Text style={[Typography.headlineSmall, { color: colors.text, marginTop: Spacing.xl }]}>Maximum Distance</Text>
        <View style={styles.row}>
          <Input
            label="Miles"
            placeholder="50"
            value={maxDistance}
            onChangeText={setMaxDistance}
            onBlur={() => setMaxDistance(clamp(maxDistance, 1, MAX_DISTANCE))}
            keyboardType="number-pad"
            containerStyle={{ flex: 1 }}
          />
          <Text style={[Typography.bodyLarge, { color: colors.textSecondary, marginLeft: Spacing.md, marginTop: 24 }]}>miles away</Text>
        </View>
      </View>
      <View style={styles.footer}>
        <Button
          title="Continue"
          onPress={() => navigation.navigate('OnboardingLocation', {
            ...route.params,
            minAge: parseInt(minAge) || DEFAULT_MIN_AGE,
            maxAge: parseInt(maxAge) || DEFAULT_MAX_AGE,
            maxDistance: parseInt(maxDistance) || DEFAULT_MAX_DISTANCE,
          })}
          size="lg"
          style={{ width: '100%' }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  progress: { marginHorizontal: Spacing.lg, marginTop: Spacing.sm },
  header: { paddingHorizontal: Spacing.sm, alignItems: 'flex-start' },
  content: { flex: 1, paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', marginTop: Spacing.md },
  footer: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
});
