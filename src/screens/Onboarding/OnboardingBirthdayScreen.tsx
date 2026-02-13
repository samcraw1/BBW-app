import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button, Input, ProgressBar } from '../../components';
import { useThemeStore } from '../../store';
import { Spacing, Typography } from '../../constants';

export function OnboardingBirthdayScreen({ navigation, route }: any) {
  const { theme } = useThemeStore();
  const { colors } = theme;
  const [month, setMonth] = useState('');
  const [day, setDay] = useState('');
  const [year, setYear] = useState('');
  const [error, setError] = useState('');

  const validate = () => {
    const m = parseInt(month, 10);
    const d = parseInt(day, 10);
    const y = parseInt(year, 10);
    if (!m || m < 1 || m > 12) { setError('Invalid month'); return false; }
    if (!d || d < 1 || d > 31) { setError('Invalid day'); return false; }
    if (!y || y < 1920 || y > new Date().getFullYear() - 18) {
      setError('You must be at least 18 years old');
      return false;
    }
    const dob = new Date(y, m - 1, d);
    const age = Math.floor((Date.now() - dob.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
    if (age < 18) { setError('You must be at least 18 years old'); return false; }
    return true;
  };

  const handleContinue = () => {
    if (!validate()) return;
    const dob = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    navigation.navigate('OnboardingGender', { ...route.params, dateOfBirth: dob.toISOString() });
  };

  const isComplete = month.length >= 1 && day.length >= 1 && year.length === 4;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ProgressBar progress={2 / 10} style={styles.progress} />
      <View style={styles.header}>
        <Button title="" onPress={() => navigation.goBack()} variant="ghost" icon={<Ionicons name="arrow-back" size={24} color={colors.text} />} />
      </View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <View style={styles.content}>
          <Text style={[Typography.displayMedium, { color: colors.text }]}>When's your birthday?</Text>
          <Text style={[Typography.bodyLarge, { color: colors.textSecondary, marginTop: Spacing.sm }]}>
            You must be at least 18 to use CurvdUp
          </Text>
          <View style={styles.dateRow}>
            <Input placeholder="MM" value={month} onChangeText={(t) => { setMonth(t.replace(/\D/g, '').slice(0, 2)); setError(''); }} keyboardType="number-pad" containerStyle={{ flex: 1 }} />
            <Input placeholder="DD" value={day} onChangeText={(t) => { setDay(t.replace(/\D/g, '').slice(0, 2)); setError(''); }} keyboardType="number-pad" containerStyle={{ flex: 1 }} />
            <Input placeholder="YYYY" value={year} onChangeText={(t) => { setYear(t.replace(/\D/g, '').slice(0, 4)); setError(''); }} keyboardType="number-pad" containerStyle={{ flex: 1.5 }} />
          </View>
          {error ? <Text style={[Typography.bodySmall, { color: colors.error, marginTop: Spacing.sm }]}>{error}</Text> : null}
        </View>
        <View style={styles.footer}>
          <Button title="Continue" onPress={handleContinue} disabled={!isComplete} size="lg" style={{ width: '100%' }} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  progress: { marginHorizontal: Spacing.lg, marginTop: Spacing.sm },
  header: { paddingHorizontal: Spacing.sm, alignItems: 'flex-start' },
  content: { flex: 1, paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg },
  dateRow: { flexDirection: 'row', gap: 12, marginTop: Spacing.xl },
  footer: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
});
