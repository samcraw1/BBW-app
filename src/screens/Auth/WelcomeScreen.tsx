import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../../components';
import { useThemeStore } from '../../store';
import { useAuthStore } from '../../store';
import { Spacing, Typography, BorderRadius } from '../../constants';

const { width } = Dimensions.get('window');

export function WelcomeScreen({ navigation }: any) {
  const { theme } = useThemeStore();
  const { colors } = theme;
  const { signInWithApple, signInWithGoogle } = useAuthStore();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={theme === (useThemeStore.getState().theme) ? 'dark-content' : 'light-content'} />

      {/* Logo Section */}
      <View style={styles.logoSection}>
        <View style={[styles.logoContainer, { backgroundColor: colors.primary }]}>
          <Ionicons name="heart" size={48} color="#FFFFFF" />
        </View>
        <Text style={[Typography.displayLarge, { color: colors.text, marginTop: Spacing.lg }]}>
          CurvdUp
        </Text>
        <Text
          style={[
            Typography.bodyLarge,
            { color: colors.textSecondary, textAlign: 'center', marginTop: Spacing.sm, paddingHorizontal: Spacing.xl },
          ]}
        >
          Where real connections happen. Dating designed for you.
        </Text>
      </View>

      {/* Auth Buttons */}
      <View style={styles.buttonSection}>
        <Button
          title="Continue with Phone"
          onPress={() => navigation.navigate('PhoneEntry')}
          variant="primary"
          size="lg"
          icon={<Ionicons name="call-outline" size={20} color="#FFFFFF" />}
          style={styles.button}
        />

        <Button
          title="Continue with Apple"
          onPress={() => signInWithApple()}
          variant="secondary"
          size="lg"
          icon={<Ionicons name="logo-apple" size={20} color={colors.text} />}
          style={styles.button}
        />

        <Button
          title="Continue with Google"
          onPress={() => signInWithGoogle()}
          variant="secondary"
          size="lg"
          icon={<Ionicons name="logo-google" size={20} color={colors.text} />}
          style={styles.button}
        />

        <Text
          style={[
            Typography.bodySmall,
            {
              color: colors.textTertiary,
              textAlign: 'center',
              marginTop: Spacing.lg,
              paddingHorizontal: Spacing.lg,
            },
          ]}
        >
          By continuing, you agree to our Terms of Service and Privacy Policy
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  logoSection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoContainer: {
    width: 96,
    height: 96,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonSection: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  button: {
    width: '100%',
    marginBottom: Spacing.sm + 4,
  },
});
