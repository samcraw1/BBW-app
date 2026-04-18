import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useThemeStore, useAuthStore } from '../../store';
import { Spacing, Typography, BorderRadius } from '../../constants';

function SettingsRow({ icon, label, onPress, rightElement, danger }: {
  icon: string; label: string; onPress?: () => void; rightElement?: React.ReactNode; danger?: boolean;
}) {
  const { theme } = useThemeStore();
  const { colors } = theme;
  return (
    <TouchableOpacity style={[styles.row, { borderBottomColor: colors.borderLight }]} onPress={onPress} disabled={!onPress && !rightElement}>
      <Ionicons name={icon as any} size={22} color={danger ? colors.error : colors.textSecondary} />
      <Text style={[Typography.bodyLarge, { color: danger ? colors.error : colors.text, flex: 1, marginLeft: Spacing.md }]}>{label}</Text>
      {rightElement || (onPress && <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />)}
    </TouchableOpacity>
  );
}

function SectionHeader({ title }: { title: string }) {
  const { theme } = useThemeStore();
  return (
    <Text style={[Typography.labelSmall, { color: theme.colors.textTertiary, paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg, paddingBottom: Spacing.xs, textTransform: 'uppercase', letterSpacing: 1 }]}>
      {title}
    </Text>
  );
}

export function SettingsScreen({ navigation }: any) {
  const { theme, mode, toggleMode } = useThemeStore();
  const { colors } = theme;
  const { signOut, deleteAccount } = useAuthStore();

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert('Delete Account', 'This action is permanent and cannot be undone. All your data will be deleted.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const { error } = await deleteAccount();
          if (error) {
            Alert.alert('Could not delete account', error.message);
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[Typography.headlineLarge, { color: colors.text, marginLeft: Spacing.md }]}>Settings</Text>
      </View>

      <ScrollView>
        <SectionHeader title="Account" />
        <SettingsRow icon="person-outline" label="Edit Profile" onPress={() => {}} />
        <SettingsRow icon="call-outline" label="Phone Number" onPress={() => {}} />
        <SettingsRow icon="mail-outline" label="Email" onPress={() => {}} />

        <SectionHeader title="Appearance" />
        <SettingsRow
          icon="moon-outline"
          label="Dark Mode"
          rightElement={<Switch value={mode === 'dark'} onValueChange={toggleMode} trackColor={{ true: colors.primary }} />}
        />

        <SectionHeader title="Discovery" />
        <SettingsRow icon="location-outline" label="Maximum Distance" onPress={() => {}} />
        <SettingsRow icon="people-outline" label="Age Range" onPress={() => {}} />
        <SettingsRow icon="options-outline" label="Show Me" onPress={() => {}} />

        <SectionHeader title="Notifications" />
        <SettingsRow icon="notifications-outline" label="Push Notifications" onPress={() => {}} />

        <SectionHeader title="Subscription" />
        <SettingsRow icon="diamond-outline" label="CurvdUp Premium" onPress={() => navigation.navigate('PremiumUpsell')} />
        <SettingsRow icon="refresh-outline" label="Restore Purchases" onPress={() => {}} />

        <SectionHeader title="About" />
        <SettingsRow icon="shield-checkmark-outline" label="Community Guidelines" onPress={() => {}} />
        <SettingsRow icon="document-text-outline" label="Terms of Service" onPress={() => {}} />
        <SettingsRow icon="lock-closed-outline" label="Privacy Policy" onPress={() => {}} />

        <SectionHeader title="" />
        <SettingsRow icon="log-out-outline" label="Sign Out" onPress={handleSignOut} danger />
        <SettingsRow icon="trash-outline" label="Delete Account" onPress={handleDeleteAccount} danger />

        <View style={{ height: 80 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, borderBottomWidth: 0.5 },
});
