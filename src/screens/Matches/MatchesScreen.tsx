import React, { useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, ScrollView, RefreshControl, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useThemeStore } from '../../store';
import { Spacing, Typography, BorderRadius } from '../../constants';
import { Avatar, Badge } from '../../components';
import { useMatches } from '../../hooks/useMatches';
import { formatMessageTime, truncateText } from '../../utils/helpers';
import { MatchWithProfile } from '../../types';

export function MatchesScreen({ navigation }: any) {
  const { theme } = useThemeStore();
  const { colors } = theme;
  const { newMatches, conversations, isLoading, refresh } = useMatches();

  const navigateToChat = useCallback((match: MatchWithProfile) => {
    const primaryPhoto = match.profile.photos.find((p) => p.is_primary) || match.profile.photos[0];
    navigation.navigate('Chat', {
      matchId: match.match.id,
      profileName: match.profile.user.name,
      profilePhoto: primaryPhoto?.url || primaryPhoto?.storage_path,
    });
  }, [navigation]);

  const renderNewMatch = ({ item }: { item: MatchWithProfile }) => {
    const photo = item.profile.photos.find((p) => p.is_primary) || item.profile.photos[0];
    return (
      <TouchableOpacity style={styles.newMatchItem} onPress={() => navigateToChat(item)}>
        <Avatar uri={photo?.url || photo?.storage_path} name={item.profile.user.name} size={72} showBorder />
        <Text style={[Typography.labelSmall, { color: colors.text, marginTop: 4, textAlign: 'center' }]} numberOfLines={1}>
          {item.profile.user.name}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderConversation = ({ item }: { item: MatchWithProfile }) => {
    const photo = item.profile.photos.find((p) => p.is_primary) || item.profile.photos[0];
    return (
      <TouchableOpacity style={[styles.conversationRow, { borderBottomColor: colors.borderLight }]} onPress={() => navigateToChat(item)}>
        <Avatar uri={photo?.url || photo?.storage_path} name={item.profile.user.name} size={56} />
        <View style={styles.conversationInfo}>
          <View style={styles.conversationHeader}>
            <Text style={[Typography.labelLarge, { color: colors.text, flex: 1 }]} numberOfLines={1}>
              {item.profile.user.name}
            </Text>
            {item.lastMessage && (
              <Text style={[Typography.caption, { color: colors.textTertiary }]}>
                {formatMessageTime(item.lastMessage.created_at)}
              </Text>
            )}
          </View>
          <View style={styles.conversationPreview}>
            <Text style={[Typography.bodyMedium, { color: item.unreadCount > 0 ? colors.text : colors.textSecondary, flex: 1, fontWeight: item.unreadCount > 0 ? '600' : '400' }]} numberOfLines={1}>
              {item.lastMessage ? truncateText(item.lastMessage.content, 50) : 'Say hello!'}
            </Text>
            {item.unreadCount > 0 && (
              <View style={[styles.unreadBadge, { backgroundColor: colors.primary }]}>
                <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>{item.unreadCount}</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[Typography.headlineLarge, { color: colors.text, paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm }]}>
        Messages
      </Text>

      <FlatList
        data={conversations}
        keyExtractor={(item) => item.match.id}
        renderItem={renderConversation}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refresh} tintColor={colors.primary} />}
        ListHeaderComponent={
          newMatches.length > 0 ? (
            <View style={styles.newMatchesSection}>
              <Text style={[Typography.labelLarge, { color: colors.text, paddingHorizontal: Spacing.lg, marginBottom: Spacing.sm }]}>
                New Matches
              </Text>
              <FlatList
                data={newMatches}
                keyExtractor={(item) => item.match.id}
                renderItem={renderNewMatch}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: Spacing.lg }}
              />
            </View>
          ) : null
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="chatbubbles-outline" size={64} color={colors.textTertiary} />
            <Text style={[Typography.headlineMedium, { color: colors.text, marginTop: Spacing.lg }]}>No matches yet</Text>
            <Text style={[Typography.bodyLarge, { color: colors.textSecondary, marginTop: Spacing.sm, textAlign: 'center' }]}>
              Keep swiping to find your perfect match!
            </Text>
          </View>
        }
        contentContainerStyle={conversations.length === 0 ? { flex: 1 } : undefined}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  newMatchesSection: { paddingVertical: Spacing.md, borderBottomWidth: 0.5 },
  newMatchItem: { alignItems: 'center', marginRight: Spacing.md, width: 76 },
  conversationRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm + 4, borderBottomWidth: 0.5 },
  conversationInfo: { flex: 1, marginLeft: Spacing.sm + 4 },
  conversationHeader: { flexDirection: 'row', alignItems: 'center' },
  conversationPreview: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  unreadBadge: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginLeft: Spacing.sm },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
});
