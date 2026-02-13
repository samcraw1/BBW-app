import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useThemeStore, useUserStore, useAuthStore } from '../../store';
import { Spacing, Typography, BorderRadius, Shadows, BODY_TYPE_LABELS } from '../../constants';
import { Badge, Card } from '../../components';
import { calculateAge } from '../../utils/helpers';

export function ProfileScreen({ navigation }: any) {
  const { theme } = useThemeStore();
  const { colors } = theme;
  const { user } = useAuthStore();
  const { profile, photos, prompts, fetchProfile } = useUserStore();

  useEffect(() => {
    if (user?.id) fetchProfile(user.id);
  }, [user?.id]);

  if (!profile) return null;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[Typography.headlineLarge, { color: colors.text }]}>Profile</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Settings' as never)}>
          <Ionicons name="settings-outline" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Photos */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photosRow}>
          {photos.map((photo) => (
            <Image key={photo.id} source={{ uri: photo.url || photo.storage_path }} style={[styles.photo, { borderColor: colors.border }]} />
          ))}
        </ScrollView>

        {/* Info */}
        <View style={styles.infoSection}>
          <View style={styles.nameRow}>
            <Text style={[Typography.displayMedium, { color: colors.text }]}>
              {profile.name}, {calculateAge(profile.date_of_birth)}
            </Text>
            {profile.is_verified && <Ionicons name="checkmark-circle" size={24} color="#60A5FA" style={{ marginLeft: 8 }} />}
            {profile.is_premium && <Ionicons name="diamond" size={20} color={colors.premium} style={{ marginLeft: 8 }} />}
          </View>

          <View style={styles.badgeRow}>
            {profile.body_type && <Badge label={BODY_TYPE_LABELS[profile.body_type] || profile.body_type} />}
            {profile.city && <Badge label={profile.city} variant="secondary" />}
          </View>

          {profile.bio ? (
            <Text style={[Typography.bodyLarge, { color: colors.textSecondary, marginTop: Spacing.md }]}>
              {profile.bio}
            </Text>
          ) : null}
        </View>

        {/* Prompts */}
        {prompts.map((prompt) => (
          <Card key={prompt.id} style={{ marginHorizontal: Spacing.lg, marginTop: Spacing.md }}>
            <Text style={[Typography.labelMedium, { color: colors.primary }]}>{prompt.prompt_question}</Text>
            <Text style={[Typography.bodyLarge, { color: colors.text, marginTop: Spacing.xs }]}>{prompt.prompt_answer}</Text>
          </Card>
        ))}

        {/* Edit button */}
        <TouchableOpacity style={[styles.editBtn, { backgroundColor: colors.primary }]}>
          <Ionicons name="pencil" size={18} color="#FFFFFF" />
          <Text style={[Typography.button, { color: '#FFFFFF', marginLeft: Spacing.sm }]}>Edit Profile</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm },
  photosRow: { paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, gap: 10 },
  photo: { width: 110, height: 146, borderRadius: BorderRadius.md, borderWidth: 1 },
  infoSection: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm },
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  badgeRow: { flexDirection: 'row', gap: 8, marginTop: Spacing.sm },
  editBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginHorizontal: Spacing.lg, marginTop: Spacing.xl, paddingVertical: Spacing.sm + 4, borderRadius: BorderRadius.md },
});
