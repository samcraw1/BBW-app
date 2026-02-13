import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { useThemeStore, useUserStore } from '../../store';
import { Spacing, Typography, BorderRadius } from '../../constants';
import { Badge } from '../../components';
import { calculateAge } from '../../utils/helpers';
import { fetchWhoLikedMe } from '../../api/profiles';
import { ProfileCard } from '../../types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = (SCREEN_WIDTH - Spacing.lg * 2 - 12) / 2;

export function WhoLikedYouScreen({ navigation }: any) {
  const { theme } = useThemeStore();
  const { colors } = theme;
  const { profile } = useUserStore();
  const [likers, setLikers] = useState<ProfileCard[]>([]);
  const [loading, setLoading] = useState(true);
  const isPremium = profile?.is_premium || false;

  useEffect(() => {
    fetchWhoLikedMe().then((data) => {
      setLikers(data);
      setLoading(false);
    });
  }, []);

  const renderItem = ({ item }: { item: ProfileCard }) => {
    const photo = item.photos.find((p) => p.is_primary) || item.photos[0];
    return (
      <TouchableOpacity
        style={[styles.card, { backgroundColor: colors.surfaceSecondary }]}
        onPress={() => {
          if (isPremium) {
            navigation.navigate('ProfileDetail', { userId: item.user.id });
          } else {
            navigation.navigate('PremiumUpsell');
          }
        }}
      >
        <View style={styles.photoContainer}>
          <Image source={{ uri: photo?.url || photo?.storage_path }} style={styles.cardPhoto} />
          {!isPremium && (
            <BlurView intensity={80} style={StyleSheet.absoluteFill}>
              <View style={styles.lockOverlay}>
                <Ionicons name="lock-closed" size={28} color="#FFFFFF" />
              </View>
            </BlurView>
          )}
        </View>
        <View style={styles.cardInfo}>
          <Text style={[Typography.labelMedium, { color: colors.text }]} numberOfLines={1}>
            {isPremium ? `${item.user.name}, ${calculateAge(item.user.date_of_birth)}` : '???'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[Typography.headlineLarge, { color: colors.text }]}>Who Liked You</Text>
        {!isPremium && (
          <Badge label="Premium" variant="premium" />
        )}
      </View>

      {!isPremium && likers.length > 0 && (
        <TouchableOpacity
          style={[styles.upgradeBanner, { backgroundColor: colors.premium + '15' }]}
          onPress={() => navigation.navigate('PremiumUpsell')}
        >
          <Ionicons name="diamond" size={20} color={colors.premium} />
          <Text style={[Typography.labelMedium, { color: colors.premium, marginLeft: Spacing.sm, flex: 1 }]}>
            {likers.length} people liked you! Upgrade to see who.
          </Text>
          <Ionicons name="chevron-forward" size={18} color={colors.premium} />
        </TouchableOpacity>
      )}

      <FlatList
        data={likers}
        keyExtractor={(item) => item.user.id}
        renderItem={renderItem}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={{ padding: Spacing.lg }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="heart-outline" size={64} color={colors.textTertiary} />
            <Text style={[Typography.headlineMedium, { color: colors.text, marginTop: Spacing.lg }]}>No likes yet</Text>
            <Text style={[Typography.bodyLarge, { color: colors.textSecondary, marginTop: Spacing.sm, textAlign: 'center' }]}>
              When someone likes your profile, they'll appear here
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm },
  upgradeBanner: { flexDirection: 'row', alignItems: 'center', marginHorizontal: Spacing.lg, padding: Spacing.md, borderRadius: BorderRadius.md },
  row: { gap: 12 },
  card: { width: CARD_WIDTH, borderRadius: BorderRadius.md, overflow: 'hidden', marginBottom: 12 },
  photoContainer: { width: '100%', aspectRatio: 3 / 4 },
  cardPhoto: { width: '100%', height: '100%', resizeMode: 'cover' },
  lockOverlay: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  cardInfo: { padding: Spacing.sm },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 100 },
});
