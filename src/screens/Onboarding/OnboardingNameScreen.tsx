import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button, Input, ProgressBar } from '../../components';
import { useThemeStore } from '../../store';
import { Spacing, Typography } from '../../constants';

export function OnboardingNameScreen({ navigation }: any) {
  const { theme } = useThemeStore();
  const { colors } = theme;
  const [name, setName] = useState('');

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ProgressBar progress={1 / 10} style={styles.progress} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <View style={styles.content}>
          <Text style={[Typography.displayMedium, { color: colors.text }]}>What's your first name?</Text>
          <Text style={[Typography.bodyLarge, { color: colors.textSecondary, marginTop: Spacing.sm }]}>
            This is how you'll appear on CurvdUp
          </Text>
          <Input
            placeholder="Your first name"
            value={name}
            onChangeText={setName}
            autoFocus
            containerStyle={{ marginTop: Spacing.xl }}
          />
        </View>
        <View style={styles.footer}>
          <Button
            title="Continue"
            onPress={() => navigation.navigate('OnboardingBirthday', { name })}
            disabled={name.trim().length < 2}
            size="lg"
            style={{ width: '100%' }}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  progress: { marginHorizontal: Spacing.lg, marginTop: Spacing.sm },
  content: { flex: 1, paddingHorizontal: Spacing.lg, paddingTop: Spacing.xl },
  footer: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
});
