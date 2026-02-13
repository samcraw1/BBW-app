import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button, ProgressBar } from '../../components';
import { useThemeStore } from '../../store';
import { Spacing, Typography, BorderRadius } from '../../constants';

const MAX_BIO_LENGTH = 300;

export function OnboardingBioScreen({ navigation, route }: any) {
  const { theme } = useThemeStore();
  const { colors } = theme;
  const [bio, setBio] = useState('');

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ProgressBar progress={6 / 10} style={styles.progress} />
      <View style={styles.header}>
        <Button title="" onPress={() => navigation.goBack()} variant="ghost" icon={<Ionicons name="arrow-back" size={24} color={colors.text} />} />
      </View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <View style={styles.content}>
          <Text style={[Typography.displayMedium, { color: colors.text }]}>About you</Text>
          <Text style={[Typography.bodyLarge, { color: colors.textSecondary, marginTop: Spacing.sm }]}>
            Write a short bio to help people get to know you
          </Text>
          <TextInput
            style={[styles.textArea, { backgroundColor: colors.surfaceSecondary, color: colors.text, borderColor: colors.border }]}
            multiline
            placeholder="Tell people what makes you, you..."
            placeholderTextColor={colors.textTertiary}
            value={bio}
            onChangeText={(t) => setBio(t.slice(0, MAX_BIO_LENGTH))}
            textAlignVertical="top"
            maxLength={MAX_BIO_LENGTH}
          />
          <Text style={[Typography.bodySmall, { color: colors.textTertiary, textAlign: 'right', marginTop: Spacing.xs }]}>
            {bio.length}/{MAX_BIO_LENGTH}
          </Text>
        </View>
        <View style={styles.footer}>
          <Button title="Continue" onPress={() => navigation.navigate('OnboardingPrompts', { ...route.params, bio })} size="lg" style={{ width: '100%' }} />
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
  textArea: { marginTop: Spacing.xl, borderRadius: BorderRadius.md, padding: Spacing.md, fontSize: 16, height: 150, borderWidth: 1 },
  footer: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
});
