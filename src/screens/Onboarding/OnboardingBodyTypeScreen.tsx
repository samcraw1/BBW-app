import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button, ProgressBar } from '../../components';
import { useThemeStore } from '../../store';
import { Spacing, Typography, BorderRadius, BODY_TYPE_LABELS } from '../../constants';
import { BodyType } from '../../types';

const bodyTypes = Object.keys(BODY_TYPE_LABELS) as BodyType[];

export function OnboardingBodyTypeScreen({ navigation, route }: any) {
  const { theme } = useThemeStore();
  const { colors } = theme;
  const [selected, setSelected] = useState<BodyType | null>(null);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ProgressBar progress={5 / 10} style={styles.progress} />
      <View style={styles.header}>
        <Button title="" onPress={() => navigation.goBack()} variant="ghost" icon={<Ionicons name="arrow-back" size={24} color={colors.text} />} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[Typography.displayMedium, { color: colors.text }]}>How would you describe yourself?</Text>
        <Text style={[Typography.bodyLarge, { color: colors.textSecondary, marginTop: Spacing.sm }]}>
          Choose what feels right. This helps us connect you with the right people.
        </Text>
        <View style={styles.options}>
          {bodyTypes.map((bt) => (
            <TouchableOpacity
              key={bt}
              style={[
                styles.option,
                { backgroundColor: selected === bt ? colors.primary : colors.surfaceSecondary, borderColor: selected === bt ? colors.primary : colors.border },
              ]}
              onPress={() => setSelected(bt)}
            >
              <Text style={[Typography.labelMedium, { color: selected === bt ? '#FFFFFF' : colors.text }]}>
                {BODY_TYPE_LABELS[bt]}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <Button title="Continue" onPress={() => navigation.navigate('OnboardingBio', { ...route.params, bodyType: selected })} disabled={!selected} size="lg" style={{ width: '100%' }} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  progress: { marginHorizontal: Spacing.lg, marginTop: Spacing.sm },
  header: { paddingHorizontal: Spacing.sm, alignItems: 'flex-start' },
  content: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg, paddingBottom: Spacing.lg },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: Spacing.xl },
  option: { paddingVertical: Spacing.sm + 2, paddingHorizontal: Spacing.md, borderRadius: BorderRadius.full, borderWidth: 1.5 },
  footer: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
});
