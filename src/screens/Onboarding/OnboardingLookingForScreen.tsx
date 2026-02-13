import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button, ProgressBar } from '../../components';
import { useThemeStore } from '../../store';
import { Spacing, Typography, BorderRadius, LOOKING_FOR_LABELS } from '../../constants';
import { LookingFor } from '../../types';

const options: { key: LookingFor; icon: string }[] = [
  { key: 'relationship', icon: 'heart' },
  { key: 'casual', icon: 'sparkles' },
  { key: 'friends', icon: 'people' },
  { key: 'open', icon: 'infinite' },
];

export function OnboardingLookingForScreen({ navigation, route }: any) {
  const { theme } = useThemeStore();
  const { colors } = theme;
  const [selected, setSelected] = useState<LookingFor | null>(null);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ProgressBar progress={8 / 10} style={styles.progress} />
      <View style={styles.header}>
        <Button title="" onPress={() => navigation.goBack()} variant="ghost" icon={<Ionicons name="arrow-back" size={24} color={colors.text} />} />
      </View>
      <View style={styles.content}>
        <Text style={[Typography.displayMedium, { color: colors.text }]}>What are you looking for?</Text>
        <View style={styles.options}>
          {options.map((opt) => (
            <TouchableOpacity
              key={opt.key}
              style={[styles.option, { backgroundColor: selected === opt.key ? colors.primary : colors.surfaceSecondary, borderColor: selected === opt.key ? colors.primary : colors.border }]}
              onPress={() => setSelected(opt.key)}
            >
              <Ionicons name={opt.icon as any} size={24} color={selected === opt.key ? '#FFFFFF' : colors.primary} />
              <Text style={[Typography.labelLarge, { color: selected === opt.key ? '#FFFFFF' : colors.text, marginTop: Spacing.sm }]}>
                {LOOKING_FOR_LABELS[opt.key]}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      <View style={styles.footer}>
        <Button title="Continue" onPress={() => navigation.navigate('OnboardingPreferences', { ...route.params, lookingFor: selected })} disabled={!selected} size="lg" style={{ width: '100%' }} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  progress: { marginHorizontal: Spacing.lg, marginTop: Spacing.sm },
  header: { paddingHorizontal: Spacing.sm, alignItems: 'flex-start' },
  content: { flex: 1, paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg },
  options: { marginTop: Spacing.xl, flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  option: { width: '47%', paddingVertical: Spacing.lg, borderRadius: BorderRadius.lg, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
});
