import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../../components';
import { useThemeStore, useAuthStore } from '../../store';
import { Spacing, Typography, BorderRadius } from '../../constants';

const CODE_LENGTH = 6;

export function PhoneVerifyScreen({ navigation, route }: any) {
  const { phoneNumber } = route.params;
  const { theme } = useThemeStore();
  const { colors } = theme;
  const { verifyOtp, signInWithPhone } = useAuthStore();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const handleCodeChange = async (text: string) => {
    const cleaned = text.replace(/\D/g, '').slice(0, CODE_LENGTH);
    setCode(cleaned);
    setError('');

    if (cleaned.length === CODE_LENGTH) {
      setLoading(true);
      const { error: authError } = await verifyOtp(phoneNumber, cleaned);
      setLoading(false);

      if (authError) {
        setError('Invalid code. Please try again.');
        setCode('');
      }
    }
  };

  const handleResend = async () => {
    setCode('');
    setError('');
    await signInWithPhone(phoneNumber);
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
            Enter your code
          </Text>
          <Text
            style={[
              Typography.bodyLarge,
              { color: colors.textSecondary, marginTop: Spacing.sm },
            ]}
          >
            Sent to {phoneNumber}
          </Text>

          {/* Hidden input */}
          <TextInput
            ref={inputRef}
            value={code}
            onChangeText={handleCodeChange}
            keyboardType="number-pad"
            maxLength={CODE_LENGTH}
            autoFocus
            style={styles.hiddenInput}
          />

          {/* Visual code display */}
          <View style={styles.codeContainer}>
            {Array.from({ length: CODE_LENGTH }).map((_, index) => (
              <View
                key={index}
                style={[
                  styles.codeBox,
                  {
                    backgroundColor: colors.surfaceSecondary,
                    borderColor:
                      index === code.length
                        ? colors.primary
                        : error
                        ? colors.error
                        : 'transparent',
                  },
                ]}
              >
                <Text style={[Typography.displayMedium, { color: colors.text }]}>
                  {code[index] || ''}
                </Text>
              </View>
            ))}
          </View>

          {error ? (
            <Text
              style={[
                Typography.bodyMedium,
                { color: colors.error, textAlign: 'center', marginTop: Spacing.md },
              ]}
            >
              {error}
            </Text>
          ) : null}

          {loading && (
            <Text
              style={[
                Typography.bodyMedium,
                { color: colors.textSecondary, textAlign: 'center', marginTop: Spacing.md },
              ]}
            >
              Verifying...
            </Text>
          )}
        </View>

        <View style={styles.footer}>
          <Button
            title="Resend Code"
            onPress={handleResend}
            variant="ghost"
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
    alignItems: 'center',
  },
  hiddenInput: {
    position: 'absolute',
    opacity: 0,
    height: 0,
    width: 0,
  },
  codeContainer: {
    flexDirection: 'row',
    gap: 8,
    marginTop: Spacing.xl,
  },
  codeBox: {
    width: 48,
    height: 56,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
  },
});
