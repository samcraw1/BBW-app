import React, { useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, Dimensions, Image, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useSharedValue, useAnimatedStyle, withSpring, withTiming, runOnJS, interpolate,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';
import { useThemeStore, useMatchStore } from '../../store';
import { Spacing, Typography, BorderRadius, Shadows } from '../../constants';
import { Badge } from '../../components';
import { calculateAge } from '../../utils/helpers';
import { BODY_TYPE_LABELS } from '../../constants';
import { useDiscover } from '../../hooks/useDiscover';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.3;

export function DiscoverScreen({ navigation }: any) {
  const { theme } = useThemeStore();
  const { colors } = theme;
  const {
    currentProfile, isLoading, isOutOfProfiles, newMatchProfile, newMatchId,
    processSwipe, nextProfile, clearNewMatch, loadProfiles, requestLocation, refreshLocation,
  } = useDiscover();

  const openNewMatchChat = () => {
    if (!newMatchProfile || !newMatchId) {
      clearNewMatch();
      return;
    }
    const profile = newMatchProfile;
    const matchId = newMatchId;
    const primary = profile.photos.find((p) => p.is_primary) || profile.photos[0];
    clearNewMatch();
    navigation.navigate('Chat', {
      matchId,
      profileName: profile.user.name,
      profilePhoto: primary?.url || primary?.storage_path,
    });
  };

  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const cardRotation = useSharedValue(0);
  const likeOpacity = useSharedValue(0);
  const passOpacity = useSharedValue(0);

  useEffect(() => {
    const init = async () => {
      await requestLocation();
      await refreshLocation();
    };
    init();
  }, []);

  const resetCard = () => {
    translateX.value = withSpring(0);
    translateY.value = withSpring(0);
    cardRotation.value = withSpring(0);
    likeOpacity.value = withTiming(0);
    passOpacity.value = withTiming(0);
  };

  const handleSwipe = useCallback(async (action: 'like' | 'pass' | 'super_like') => {
    if (!currentProfile) return;
    Haptics.impactAsync(
      action === 'super_like' ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Medium
    );

    await processSwipe({ swiped_id: currentProfile.user.id, action });
    nextProfile();
    resetCard();
  }, [currentProfile]);

  const swipeRight = useCallback(() => handleSwipe('like'), [handleSwipe]);
  const swipeLeft = useCallback(() => handleSwipe('pass'), [handleSwipe]);

  const gesture = Gesture.Pan()
    .onUpdate((event) => {
      translateX.value = event.translationX;
      translateY.value = event.translationY * 0.4;
      cardRotation.value = interpolate(event.translationX, [-SCREEN_WIDTH, 0, SCREEN_WIDTH], [-15, 0, 15]);
      likeOpacity.value = interpolate(event.translationX, [0, SWIPE_THRESHOLD], [0, 1]);
      passOpacity.value = interpolate(event.translationX, [-SWIPE_THRESHOLD, 0], [1, 0]);
    })
    .onEnd((event) => {
      if (event.translationX > SWIPE_THRESHOLD) {
        translateX.value = withTiming(SCREEN_WIDTH * 1.5, { duration: 300 });
        runOnJS(swipeRight)();
      } else if (event.translationX < -SWIPE_THRESHOLD) {
        translateX.value = withTiming(-SCREEN_WIDTH * 1.5, { duration: 300 });
        runOnJS(swipeLeft)();
      } else {
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
        cardRotation.value = withSpring(0);
        likeOpacity.value = withTiming(0);
        passOpacity.value = withTiming(0);
      }
    });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { rotate: `${cardRotation.value}deg` },
    ],
  }));

  const likeOverlayStyle = useAnimatedStyle(() => ({ opacity: likeOpacity.value }));
  const passOverlayStyle = useAnimatedStyle(() => ({ opacity: passOpacity.value }));

  if (isLoading && !currentProfile) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} style={{ flex: 1 }} />
      </SafeAreaView>
    );
  }

  if (isOutOfProfiles) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.emptyState}>
          <Ionicons name="search-outline" size={64} color={colors.textTertiary} />
          <Text style={[Typography.headlineMedium, { color: colors.text, marginTop: Spacing.lg, textAlign: 'center' }]}>
            No more profiles
          </Text>
          <Text style={[Typography.bodyLarge, { color: colors.textSecondary, marginTop: Spacing.sm, textAlign: 'center' }]}>
            Check back later for new people nearby
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const profile = currentProfile;
  const primaryPhoto = profile?.photos.find((p) => p.is_primary) || profile?.photos[0];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={styles.headerRow}>
        <Text style={[Typography.headlineLarge, { color: colors.primary }]}>CurvdUp</Text>
        <TouchableOpacity onPress={() => navigation.navigate('PremiumUpsell')}>
          <Ionicons name="diamond-outline" size={24} color={colors.premium} />
        </TouchableOpacity>
      </View>

      {/* Card */}
      {profile && (
        <GestureDetector gesture={gesture}>
          <Animated.View style={[styles.card, cardStyle, { backgroundColor: colors.surface }]}>
            <TouchableOpacity
              activeOpacity={0.95}
              onPress={() => navigation.navigate('ProfileDetail', { userId: profile.user.id })}
              style={{ flex: 1 }}
            >
              {primaryPhoto && (
                <Image source={{ uri: primaryPhoto.url || primaryPhoto.storage_path }} style={styles.cardImage} />
              )}
              <View style={[styles.cardOverlay]}>
                <View style={styles.cardInfo}>
                  <View style={styles.nameRow}>
                    <Text style={[Typography.displayMedium, { color: '#FFFFFF' }]}>
                      {profile.user.name}, {calculateAge(profile.user.date_of_birth)}
                    </Text>
                    {profile.user.is_verified && (
                      <Ionicons name="checkmark-circle" size={24} color="#60A5FA" style={{ marginLeft: 8 }} />
                    )}
                  </View>
                  {profile.user.body_type && (
                    <Badge label={BODY_TYPE_LABELS[profile.user.body_type] || profile.user.body_type} variant="secondary" style={{ marginTop: 6 }} />
                  )}
                  {profile.distance != null && (
                    <Text style={[Typography.bodyMedium, { color: 'rgba(255,255,255,0.8)', marginTop: 4 }]}>
                      {Math.round(profile.distance)} mi away
                    </Text>
                  )}
                </View>
              </View>

              {/* LIKE overlay */}
              <Animated.View style={[styles.stampOverlay, styles.likeStamp, likeOverlayStyle]}>
                <Text style={styles.stampText}>LIKE</Text>
              </Animated.View>
              {/* PASS overlay */}
              <Animated.View style={[styles.stampOverlay, styles.passStamp, passOverlayStyle]}>
                <Text style={[styles.stampText, { color: '#EF4444', borderColor: '#EF4444' }]}>NOPE</Text>
              </Animated.View>
            </TouchableOpacity>
          </Animated.View>
        </GestureDetector>
      )}

      {/* Action buttons */}
      <View style={styles.actions}>
        <TouchableOpacity style={[styles.actionBtn, styles.actionBtnSmall, { backgroundColor: colors.surfaceSecondary }]} onPress={() => handleSwipe('pass')}>
          <Ionicons name="close" size={28} color={colors.pass} />
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.superLike + '15' }]} onPress={() => handleSwipe('super_like')}>
          <Ionicons name="star" size={28} color={colors.superLike} />
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, styles.actionBtnSmall, { backgroundColor: colors.like + '15' }]} onPress={() => handleSwipe('like')}>
          <Ionicons name="heart" size={28} color={colors.like} />
        </TouchableOpacity>
      </View>

      {/* Match celebration overlay */}
      {newMatchProfile && (
        <View style={[StyleSheet.absoluteFill, styles.matchOverlay]}>
          <View style={styles.matchContent}>
            <Text style={[Typography.displayLarge, { color: '#FFFFFF', textAlign: 'center' }]}>It's a Match!</Text>
            <Text style={[Typography.bodyLarge, { color: 'rgba(255,255,255,0.8)', textAlign: 'center', marginTop: Spacing.sm }]}>
              You and {newMatchProfile.user.name} liked each other
            </Text>
            <View style={styles.matchActions}>
              <Button title="Send a Message" onPress={openNewMatchChat} variant="primary" size="lg" style={{ flex: 1 }} />
              <Button title="Keep Swiping" onPress={clearNewMatch} variant="outline" size="lg" style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

// Import Button at function level to avoid circular deps
import { Button } from '../../components';

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm },
  card: { flex: 1, marginHorizontal: Spacing.md, marginBottom: Spacing.sm, borderRadius: BorderRadius.xl, overflow: 'hidden', ...Shadows.lg },
  cardImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  cardOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'flex-end' },
  cardInfo: { padding: Spacing.lg, paddingBottom: Spacing.xl, backgroundColor: 'rgba(0,0,0,0.4)' },
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  stampOverlay: { position: 'absolute', top: 40, padding: 8, borderRadius: 8, borderWidth: 3, zIndex: 10 },
  likeStamp: { left: 20, borderColor: '#10B981' },
  passStamp: { right: 20, borderColor: '#EF4444' },
  stampText: { fontSize: 32, fontWeight: '800', color: '#10B981' },
  actions: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 20, paddingVertical: Spacing.md, paddingBottom: Spacing.sm },
  actionBtn: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  actionBtnSmall: { width: 52, height: 52, borderRadius: 26 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  matchOverlay: { backgroundColor: 'rgba(0,0,0,0.85)', alignItems: 'center', justifyContent: 'center', zIndex: 100 },
  matchContent: { padding: Spacing.xl, alignItems: 'center' },
  matchActions: { flexDirection: 'row', gap: 12, marginTop: Spacing.xl, width: '100%' },
});
