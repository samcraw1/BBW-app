import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button, ProgressBar } from '../../components';
import { useThemeStore } from '../../store';
import { Spacing, Typography, BorderRadius, GENDER_LABELS } from '../../constants';
import { Gender } from '../../types';

const genders: Gender[] = ['female', 'male', 'non_binary', 'other'];

export function OnboardingGenderScreen({ navigation, route }: any) {
  const { theme } = useThemeStore();
  const { colors } = theme;
  const [selected, setSelected] = useState<Gender | null>(null);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ProgressBar progress={3 / 10} style={styles.progress} />
      <View style={styles.header}>
        <Button title="" onPress={() => navigation.goBack()} variant="ghost" icon={<Ionicons name="arrow-back" size={24} color={colors.text} />} />
      </View>
      <View style={styles.content}>
        <Text style={[Typography.displayMedium, { color: colors.text }]}>I am a...</Text>
        <View style={styles.options}>
          {genders.map((g) => (
            <TouchableOpacity
              key={g}
              style={[
                styles.option,
                { backgroundColor: selected === g ? colors.primary : colors.surfaceSecondary, borderColor: selected === g ? colors.primary : colors.border },
              ]}
              onPress={() => setSelected(g)}
            >
              <Text style={[Typography.labelLarge, { color: selected === g ? '#FFFFFF' : colors.text }]}>
                {GENDER_LABELS[g]}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      <View style={styles.footer}>
        <Button title="Continue" onPress={() => navigation.navigate('OnboardingPhotos', { ...route.params, gender: selected })} disabled={!selected} size="lg" style={{ width: '100%' }} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  progress: { marginHorizontal: Spacing.lg, marginTop: Spacing.sm },
  header: { paddingHorizontal: Spacing.sm, alignItems: 'flex-start' },
  content: { flex: 1, paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg },
  options: { marginTop: Spacing.xl, gap: 12 },
  option: { paddingVertical: Spacing.md, paddingHorizontal: Spacing.lg, borderRadius: BorderRadius.md, borderWidth: 1.5, alignItems: 'center' },
  footer: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
});
