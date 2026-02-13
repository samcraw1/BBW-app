import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button, Input } from '../../components';
import { useThemeStore, useAuthStore } from '../../store';
import { Spacing, Typography } from '../../constants';
import { validatePhone } from '../../utils/helpers';

export function PhoneEntryScreen({ navigation }: any) {
  const { theme } = useThemeStore();
  const { colors } = theme;
  const { signInWithPhone } = useAuthStore();
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!validatePhone(phone)) {
      setError('Please enter a valid phone number');
      return;
    }

    setLoading(true);
    setError('');

    const { error: authError } = await signInWithPhone(phone);
    setLoading(false);

    if (authError) {
      setError(authError.message);
    } else {
      navigation.navigate('PhoneVerify', { phoneNumber: phone });
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <View style={styles.header}>
          <Button
            title=""
            onPress={() => navigation.goBack()}
            variant="ghost"
            icon={<Ionicons name="arrow-back" size={24} color={colors.text} />}
          />
        </View>

        <View style={styles.content}>
          <Text style={[Typography.displayMedium, { color: colors.text }]}>
            What's your number?
          </Text>
          <Text
            style={[
              Typography.bodyLarge,
              { color: colors.textSecondary, marginTop: Spacing.sm },
            ]}
          >
            We'll send you a verification code
          </Text>

          <Input
            label="Phone Number"
            placeholder="+1 (555) 000-0000"
            value={phone}
            onChangeText={(text) => {
              setPhone(text);
              setError('');
            }}
            error={error}
            keyboardType="phone-pad"
            autoFocus
            containerStyle={{ marginTop: Spacing.xl }}
          />
        </View>

        <View style={styles.footer}>
          <Button
            title="Send Code"
            onPress={handleSubmit}
            loading={loading}
            disabled={phone.length < 10}
            size="lg"
            style={{ width: '100%' }}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.sm,
    paddingTop: Spacing.sm,
    alignItems: 'flex-start',
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
  },
  footer: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
  },
});
