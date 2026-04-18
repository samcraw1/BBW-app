import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Image, Dimensions, TouchableOpacity, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useThemeStore } from '../../store';
import { Spacing, Typography, BorderRadius, BODY_TYPE_LABELS, LOOKING_FOR_LABELS } from '../../constants';
import { Badge, Card, Button } from '../../components';
import { calculateAge } from '../../utils/helpers';
import { fetchProfileById, reportUser, blockUser } from '../../api/profiles';
import { ProfileCard } from '../../types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export function ProfileDetailScreen({ navigation, route }: any) {
  const { userId } = route.params;
  const { theme } = useThemeStore();
  const { colors } = theme;
  const [profile, setProfile] = useState<ProfileCard | null>(null);
  const [photoIndex, setPhotoIndex] = useState(0);

  useEffect(() => {
    fetchProfileById(userId).then(setProfile);
  }, [userId]);

  if (!profile) return null;

  const { user, photos, prompts } = profile;

  const submitReport = async (reason: 'fake' | 'harassment' | 'inappropriate') => {
    const { error } = await reportUser(userId, reason);
    Alert.alert(
      error ? 'Report failed' : 'Report submitted',
      error ? error.message : 'Thanks — our team will review this profile.',
    );
  };

  const handleReport = () => {
    Alert.alert('Report User', 'Why are you reporting this user?', [
      { text: 'Fake Profile', onPress: () => submitReport('fake') },
      { text: 'Harassment', onPress: () => submitReport('harassment') },
      { text: 'Inappropriate', onPress: () => submitReport('inappropriate') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleBlock = () => {
    Alert.alert('Block User', `Block ${user.name}? They won't be able to see your profile.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Block',
        style: 'destructive',
        onPress: async () => {
          const { error } = await blockUser(userId);
          if (error) {
            Alert.alert('Could not block', error.message);
            return;
          }
          navigation.goBack();
        },
      },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView>
        {/* Photo carousel */}
        <View style={styles.photoSection}>
          <ScrollView
            horizontal pagingEnabled showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => setPhotoIndex(Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH))}
          >
            {photos.map((photo) => (
              <Image key={photo.id} source={{ uri: photo.url || photo.storage_path }} style={styles.fullPhoto} />
            ))}
          </ScrollView>
          {/* Photo indicators */}
          <View style={styles.indicators}>
            {photos.map((_, i) => (
              <View key={i} style={[styles.indicator, { backgroundColor: i === photoIndex ? '#FFFFFF' : 'rgba(255,255,255,0.4)' }]} />
            ))}
          </View>
          {/* Close button */}
          <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="close" size={28} color="#FFFFFF" />
          </TouchableOpacity>
          {/* More options */}
          <TouchableOpacity style={styles.moreBtn} onPress={() => Alert.alert('Options', '', [
            { text: 'Report', onPress: handleReport },
            { text: 'Block', style: 'destructive', onPress: handleBlock },
            { text: 'Cancel', style: 'cancel' },
          ])}>
            <Ionicons name="ellipsis-horizontal" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Profile info */}
        <View style={styles.info}>
          <View style={styles.nameRow}>
            <Text style={[Typography.displayMedium, { color: colors.text }]}>
              {user.name}, {calculateAge(user.date_of_birth)}
            </Text>
            {user.is_verified && <Ionicons name="checkmark-circle" size={24} color="#60A5FA" style={{ marginLeft: 8 }} />}
          </View>

          <View style={styles.badgeRow}>
            {user.body_type && <Badge label={BODY_TYPE_LABELS[user.body_type] || user.body_type} />}
            {user.looking_for && <Badge label={LOOKING_FOR_LABELS[user.looking_for] || user.looking_for} variant="secondary" />}
            {user.city && <Badge label={user.city} variant="secondary" />}
          </View>

          {user.bio ? (
            <Text style={[Typography.bodyLarge, { color: colors.textSecondary, marginTop: Spacing.md }]}>{user.bio}</Text>
          ) : null}

          {/* Prompts */}
          {prompts.map((prompt) => (
            <Card key={prompt.id} style={{ marginTop: Spacing.md }}>
              <Text style={[Typography.labelMedium, { color: colors.primary }]}>{prompt.prompt_question}</Text>
              <Text style={[Typography.bodyLarge, { color: colors.text, marginTop: Spacing.xs }]}>{prompt.prompt_answer}</Text>
            </Card>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  photoSection: { position: 'relative' },
  fullPhoto: { width: SCREEN_WIDTH, height: SCREEN_WIDTH * 1.2, resizeMode: 'cover' },
  indicators: { position: 'absolute', top: 60, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 4 },
  indicator: { width: 8, height: 8, borderRadius: 4 },
  closeBtn: { position: 'absolute', top: 56, left: 16, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center' },
  moreBtn: { position: 'absolute', top: 56, right: 16, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center' },
  info: { padding: Spacing.lg },
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  badgeRow: { flexDirection: 'row', gap: 8, marginTop: Spacing.sm, flexWrap: 'wrap' },
});
