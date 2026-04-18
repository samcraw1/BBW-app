import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useThemeStore } from '../../store';
import { Spacing, Typography, BorderRadius, Shadows } from '../../constants';
import { Button } from '../../components';

const features = [
  { icon: 'infinite', label: 'Unlimited Likes & Super Likes', free: false, premium: true },
  { icon: 'eye', label: 'See Who Liked You', free: false, premium: true },
  { icon: 'checkmark-done', label: 'Read Receipts', free: false, premium: true },
  { icon: 'options', label: 'Advanced Filters', free: false, premium: true },
  { icon: 'sparkles', label: 'Unlimited AI Icebreakers', free: false, premium: true },
  { icon: 'rocket', label: 'Weekly Profile Boost', free: false, premium: true },
  { icon: 'ban', label: 'No Ads', free: false, premium: true },
  { icon: 'heart', label: 'Basic Likes (10/day)', free: true, premium: true },
  { icon: 'chatbubbles', label: 'Messaging', free: true, premium: true },
  { icon: 'star', label: 'AI Icebreakers (3/day)', free: true, premium: true },
];

export function PremiumUpsellScreen({ navigation }: any) {
  const { theme } = useThemeStore();
  const { colors } = theme;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.goBack()}>
        <Ionicons name="close" size={28} color={colors.text} />
      </TouchableOpacity>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.heroSection}>
          <View style={[styles.iconBg, { backgroundColor: colors.premium + '20' }]}>
            <Ionicons name="diamond" size={48} color={colors.premium} />
          </View>
          <Text style={[Typography.displayLarge, { color: colors.text, marginTop: Spacing.lg }]}>
            CurvdUp Premium
          </Text>
          <Text style={[Typography.bodyLarge, { color: colors.textSecondary, textAlign: 'center', marginTop: Spacing.sm }]}>
            Get the full dating experience. More matches, more features, more connections.
          </Text>
        </View>

        {/* Feature comparison */}
        <View style={[styles.featureTable, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.tableHeader, { borderBottomColor: colors.border }]}>
            <Text style={[Typography.labelMedium, { color: colors.textSecondary, flex: 1 }]}>Feature</Text>
            <Text style={[Typography.labelSmall, { color: colors.textSecondary, width: 50, textAlign: 'center' }]}>Free</Text>
            <Text style={[Typography.labelSmall, { color: colors.premium, width: 60, textAlign: 'center' }]}>Premium</Text>
          </View>
          {features.map((f, i) => (
            <View key={i} style={[styles.tableRow, { borderBottomColor: colors.borderLight }]}>
              <View style={styles.featureLabel}>
                <Ionicons name={f.icon as any} size={18} color={colors.primary} />
                <Text style={[Typography.bodyMedium, { color: colors.text, marginLeft: Spacing.sm, flex: 1 }]}>{f.label}</Text>
              </View>
              <View style={{ width: 50, alignItems: 'center' }}>
                <Ionicons name={f.free ? 'checkmark' : 'close'} size={18} color={f.free ? colors.success : colors.textTertiary} />
              </View>
              <View style={{ width: 60, alignItems: 'center' }}>
                <Ionicons name="checkmark" size={18} color={colors.premium} />
              </View>
            </View>
          ))}
        </View>

        {/* Pricing */}
        <View style={styles.pricingSection}>
          <TouchableOpacity style={[styles.priceCard, { backgroundColor: colors.surface, borderColor: colors.premium, borderWidth: 2 }]}>
            <View style={[styles.bestValue, { backgroundColor: colors.premium }]}>
              <Text style={[Typography.caption, { color: '#FFFFFF', fontWeight: '700' }]}>BEST VALUE</Text>
            </View>
            <Text style={[Typography.headlineMedium, { color: colors.text }]}>Annual</Text>
            <Text style={[Typography.displayMedium, { color: colors.premium }]}>$79.99<Text style={[Typography.bodyMedium, { color: colors.textSecondary }]}>/year</Text></Text>
            <Text style={[Typography.bodySmall, { color: colors.textSecondary }]}>$6.67/month — Save 49%</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.priceCard, { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }]}>
            <Text style={[Typography.headlineMedium, { color: colors.text }]}>Monthly</Text>
            <Text style={[Typography.displayMedium, { color: colors.text }]}>$12.99<Text style={[Typography.bodyMedium, { color: colors.textSecondary }]}>/month</Text></Text>
          </TouchableOpacity>
        </View>

        <Button
          title="Coming Soon"
          onPress={() =>
            Alert.alert(
              'Premium Coming Soon',
              "We're putting the finishing touches on Premium. We'll let you know the moment it's ready.",
            )
          }
          size="lg"
          style={{
            marginHorizontal: Spacing.lg,
            marginTop: Spacing.lg,
            backgroundColor: colors.premium,
            opacity: 0.7,
          }}
        />

        <Text style={[Typography.caption, { color: colors.textTertiary, textAlign: 'center', marginTop: Spacing.md, paddingHorizontal: Spacing.xl }]}>
          Payment will be charged to your App Store account. Subscription auto-renews unless cancelled at least 24 hours before the end of the current period.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  closeBtn: { position: 'absolute', top: 60, right: Spacing.lg, zIndex: 10 },
  scrollContent: { paddingBottom: 40 },
  heroSection: { alignItems: 'center', paddingTop: Spacing.xxl, paddingHorizontal: Spacing.lg },
  iconBg: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  featureTable: { marginHorizontal: Spacing.lg, marginTop: Spacing.xl, borderRadius: BorderRadius.lg, borderWidth: 1, overflow: 'hidden' },
  tableHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderBottomWidth: 1 },
  tableRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderBottomWidth: 0.5 },
  featureLabel: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  pricingSection: { flexDirection: 'row', gap: 12, marginHorizontal: Spacing.lg, marginTop: Spacing.xl },
  priceCard: { flex: 1, padding: Spacing.md, borderRadius: BorderRadius.lg, alignItems: 'center', position: 'relative', overflow: 'hidden' },
  bestValue: { position: 'absolute', top: 0, left: 0, right: 0, paddingVertical: 2, alignItems: 'center' },
});
