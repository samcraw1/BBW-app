import React, { useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button, ProgressBar } from '../../components';
import { useThemeStore, useUserStore, useAuthStore } from '../../store';
import { Spacing, Typography, BorderRadius } from '../../constants';
import { useLocation } from '../../hooks/useLocation';

export function OnboardingLocationScreen({ navigation, route }: any) {
  const { theme } = useThemeStore();
  const { colors } = theme;
  const location = useLocation();
  const { completeOnboarding } = useUserStore();
  const { setOnboarded } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState(false);

  const handleEnableLocation = async () => {
    const granted = await location.requestPermission();
    if (granted) {
      setPermissionGranted(true);
      await location.refreshLocation();
    }
  };

  const handleFinish = async () => {
    setLoading(true);
    const params = route.params;
    const { error } = await completeOnboarding({
      name: params.name,
      dateOfBirth: new Date(params.dateOfBirth),
      gender: params.gender,
      photos: params.photos || [],
      bodyType: params.bodyType,
      bio: params.bio || '',
      prompts: params.prompts || [],
      lookingFor: params.lookingFor,
      minAge: params.minAge,
      maxAge: params.maxAge,
      maxDistance: params.maxDistance,
    });

    if (!error) {
      setOnboarded(true);
    }
    setLoading(false);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ProgressBar progress={10 / 10} style={styles.progress} />
      <View style={styles.header}>
        <Button title="" onPress={() => navigation.goBack()} variant="ghost" icon={<Ionicons name="arrow-back" size={24} color={colors.text} />} />
      </View>
      <View style={styles.content}>
        <View style={[styles.iconContainer, { backgroundColor: colors.primary + '15' }]}>
          <Ionicons name="location" size={64} color={colors.primary} />
        </View>
        <Text style={[Typography.displayMedium, { color: colors.text, textAlign: 'center' }]}>
          Enable Location
        </Text>
        <Text style={[Typography.bodyLarge, { color: colors.textSecondary, textAlign: 'center', marginTop: Spacing.sm }]}>
          CurvdUp uses your location to show you people nearby. Your exact location is never shared.
        </Text>
        {permissionGranted && location.city && (
          <View style={[styles.locationBadge, { backgroundColor: colors.success + '15' }]}>
            <Ionicons name="checkmark-circle" size={20} color={colors.success} />
            <Text style={[Typography.labelMedium, { color: colors.success, marginLeft: Spacing.sm }]}>
              {location.city}
            </Text>
          </View>
        )}
      </View>
      <View style={styles.footer}>
        {!permissionGranted ? (
          <Button
            title="Enable Location"
            onPress={handleEnableLocation}
            loading={location.isLoading}
            size="lg"
            style={{ width: '100%' }}
          />
        ) : (
          <Button
            title="Let's Go!"
            onPress={handleFinish}
            loading={loading}
            size="lg"
            style={{ width: '100%' }}
          />
        )}
        {!permissionGranted && (
          <Button
            title="Skip for now"
            onPress={handleFinish}
            variant="ghost"
            style={{ width: '100%', marginTop: Spacing.sm }}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  progress: { marginHorizontal: Spacing.lg, marginTop: Spacing.sm },
  header: { paddingHorizontal: Spacing.sm, alignItems: 'flex-start' },
  content: { flex: 1, paddingHorizontal: Spacing.lg, justifyContent: 'center', alignItems: 'center' },
  iconContainer: { width: 120, height: 120, borderRadius: 60, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.lg },
  locationBadge: { flexDirection: 'row', alignItems: 'center', marginTop: Spacing.lg, paddingVertical: Spacing.sm, paddingHorizontal: Spacing.md, borderRadius: BorderRadius.full },
  footer: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
});
