import { ScrollView, StyleSheet, View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { useTheme } from '@/store/ThemeContext';
import { useAuthStore } from '@/store/useAuthStore';
import { useDashboard } from '@/features/tasks/hooks/useTasks';
import { statsApi, subscriptionsApi } from '@/features/tasks/api';
import { spacing, shadow } from '@/constants/theme';
import { Surface } from '@/components/primitives/Surface';
import { CText } from '@/components/primitives/CText';
import { deriveProfileIdentity } from '@/features/tasks/routines';

const GOAL_LABELS: Record<string, { label: string; icon: string; color: string }> = {
  fitness:      { label: 'Get Fit',       icon: 'barbell-outline',   color: '#f97316' },
  learning:     { label: 'Learn More',    icon: 'book-outline',      color: '#60a5fa' },
  mindfulness:  { label: 'Be Mindful',    icon: 'leaf-outline',      color: '#34d399' },
  productivity: { label: 'Be Productive', icon: 'rocket-outline',    color: '#a78bfa' },
  diet:         { label: 'Eat Better',    icon: 'nutrition-outline', color: '#fbbf24' },
};

const PLAN_CONFIG = {
  free:  { label: 'Free',  color: '#6b7280', gradient: ['#374151', '#1f2937'] as const },
  pro:   { label: 'Pro',   color: '#7C5CFF', gradient: ['#7C5CFF', '#5B4BFF'] as const },
  elite: { label: 'Elite', color: '#FFC14D', gradient: ['#FFC14D', '#f97316'] as const },
};

const RECORD_META: Record<string, { label: string; icon: string; unit: string }> = {
  fastest_completion:    { label: 'Fastest task',    icon: 'flash-outline',    unit: 'min' },
  longest_task_streak:   { label: 'Longest streak',  icon: 'flame-outline',    unit: 'days' },
  most_completions_week: { label: 'Best week',       icon: 'trophy-outline',   unit: 'done' },
};

export function ProfileScreenV2() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const nav = useNavigation<any>();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const { data } = useDashboard();

  const { data: records } = useQuery({
    queryKey: ['personal-records'],
    queryFn: async () => (await statsApi.personalRecords()).data,
    staleTime: 1000 * 60 * 5,
  });

  const { data: ciHistory } = useQuery({
    queryKey: ['ci-history-7'],
    queryFn: async () => (await statsApi.consistencyHistory(7)).data,
    staleTime: 1000 * 60 * 5,
  });

  const { data: subscription } = useQuery({
    queryKey: ['subscription'],
    queryFn: async () => (await subscriptionsApi.status()).data,
    staleTime: 1000 * 60 * 5,
  });

  // ── Derived values ──────────────────────────────────────────────────────────
  const streak        = data?.streak ?? 0;
  const level         = data?.level ?? 1;
  const totalXP       = data?.xp ?? 0;
  const completions   = data?.total_completions ?? 0;
  const consistency   = Math.round(data?.consistency_index ?? 0);
  const longestStreak = data?.longest_streak ?? 0;
  const coins         = data?.coins ?? 0;
  const identity      = deriveProfileIdentity(data?.tasks ?? [], data?.consistency_index ?? 0, streak);

  const goalKey  = user?.goal ?? '';
  const goalMeta = GOAL_LABELS[goalKey] ?? { label: goalKey || 'Not set', icon: 'star-outline', color: colors.primary };

  const plan     = (subscription?.plan ?? 'free') as keyof typeof PLAN_CONFIG;
  const planCfg  = PLAN_CONFIG[plan];
  const freezes  = subscription?.streak_freeze_count ?? 0;

  // CI sparkline — 7 snapshots
  const snapshots: number[] = ciHistory?.snapshots?.map((s: any) => s.score) ?? [];
  const ciMax = Math.max(...snapshots, 1);
  const ciMin = Math.min(...snapshots, 0);
  const ciRange = Math.max(ciMax - ciMin, 1);
  const ciTrend = ciHistory?.trend ?? 'stable';
  const trendColor = ciTrend === 'up' ? colors.success : ciTrend === 'down' ? colors.error : colors.warning;

  // Achievements — earned only from real data
  const achievements = [
    { key: 'first', label: 'First Win',      icon: 'trophy',           color: colors.yellow,   earned: completions >= 1 },
    { key: 's3',    label: '3-Day Streak',   icon: 'flame',            color: colors.warning,  earned: streak >= 3 },
    { key: 's7',    label: 'Week Warrior',   icon: 'shield-checkmark', color: colors.primary,  earned: longestStreak >= 7 },
    { key: 'l2',    label: 'Level 2',        icon: 'star',             color: colors.primary2, earned: level >= 2 },
    { key: 'c10',   label: '10 Done',        icon: 'checkmark-circle', color: colors.success,  earned: completions >= 10 },
    { key: 's30',   label: '30-Day Legend',  icon: 'medal',            color: colors.yellow,   earned: longestStreak >= 30 },
  ].filter(a => a.earned);

  const handleLogout = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    logout();
  };

  return (
    <View style={[s.root, { backgroundColor: colors.bg0 }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[s.scroll, { paddingTop: insets.top + spacing[4], paddingBottom: insets.bottom + 100 }]}
      >

        {/* 1 ── Hero card ─────────────────────────────────────────────────── */}
        <Surface layer="bg1" rounded="xl" border style={[s.card, shadow.sm]}>
          <LinearGradient colors={[colors.primaryWash, 'transparent']} style={StyleSheet.absoluteFill} />
          <View style={s.heroRow}>
            <Surface layer="bg2" rounded="full" border style={s.avatar}>
              <Ionicons name="person" size={32} color={colors.primary} />
            </Surface>
            <View style={{ flex: 1 }}>
              <CText variant="title">{user?.name ?? 'Athlete'}</CText>
              <CText variant="caption" tone="sub" style={{ marginTop: 2 }}>{user?.email}</CText>
              <View style={s.badgeRow}>
                {user?.email_verified && (
                  <View style={[s.pill, { backgroundColor: colors.primaryWash }]}>
                    <Ionicons name="shield-checkmark" size={11} color={colors.primary} />
                    <CText variant="micro" tone="primary">Verified</CText>
                  </View>
                )}
                <View style={[s.pill, { backgroundColor: colors.yellowDim }]}>
                  <Ionicons name="star" size={11} color={colors.yellow} />
                  <CText variant="micro" style={{ color: colors.yellow }}>Lv {level}</CText>
                </View>
                <View style={[s.pill, { backgroundColor: colors.successDim }]}>
                  <Ionicons name="pulse-outline" size={11} color={colors.success} />
                  <CText variant="micro" style={{ color: colors.success }}>CI {consistency}</CText>
                </View>
              </View>
            </View>
          </View>
        </Surface>

        {/* 2 ── Goal & Identity card ──────────────────────────────────────── */}
        <Surface layer="bg1" rounded="xl" border style={s.card}>
          <LinearGradient colors={[goalMeta.color + '18', 'transparent']} style={StyleSheet.absoluteFill} />
          <View style={s.row}>
            <View style={[s.iconCircle, { backgroundColor: goalMeta.color + '22' }]}>
              <Ionicons name={goalMeta.icon as any} size={20} color={goalMeta.color} />
            </View>
            <View style={{ flex: 1 }}>
              <CText variant="micro" tone="muted">Your goal</CText>
              <CText variant="title" style={{ marginTop: 2 }}>{goalMeta.label}</CText>
            </View>
          </View>
          <View style={[s.divider, { backgroundColor: colors.strokeSubtle }]} />
          <View style={s.row}>
            <View style={[s.iconCircle, { backgroundColor: colors.primaryWash }]}>
              <Ionicons name="sparkles-outline" size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <CText variant="micro" tone="muted">Archetype</CText>
              <CText variant="title" style={{ marginTop: 2 }}>{identity.label}</CText>
              <CText variant="caption" tone="sub" style={{ marginTop: 4 }}>{identity.description}</CText>
            </View>
          </View>
        </Surface>

        {/* 3 ── Stats grid ────────────────────────────────────────────────── */}
        <View style={s.statsGrid}>
          {([
            { label: 'Streak',   value: streak,        icon: 'flame',            color: colors.warning  },
            { label: 'Longest',  value: longestStreak, icon: 'trophy',           color: colors.yellow   },
            { label: 'XP',       value: totalXP,       icon: 'flash',            color: colors.primary  },
            { label: 'Done',     value: completions,   icon: 'checkmark-circle', color: colors.success  },
            { label: 'Level',    value: level,         icon: 'star',             color: colors.primary2 },
            { label: 'Coins',    value: coins,         icon: 'logo-bitcoin',     color: colors.yellow   },
          ] as const).map((stat, i) => (
            <Surface key={i} layer="bg1" rounded="lg" border style={s.statCard}>
              <View style={[s.statIcon, { backgroundColor: stat.color + '22' }]}>
                <Ionicons name={stat.icon as any} size={16} color={stat.color} />
              </View>
              <CText variant="title" style={{ marginTop: spacing[2] }}>{stat.value}</CText>
              <CText variant="micro" tone="muted">{stat.label}</CText>
            </Surface>
          ))}
        </View>

        {/* 4 ── Plan badge ────────────────────────────────────────────────── */}
        <Surface layer="bg1" rounded="xl" border style={s.card}>
          <LinearGradient colors={[planCfg.color + '22', 'transparent']} style={StyleSheet.absoluteFill} />
          <View style={s.planRow}>
            <View style={{ flex: 1 }}>
              <CText variant="micro" tone="muted">Current plan</CText>
              <View style={s.planBadge}>
                <View style={[s.planDot, { backgroundColor: planCfg.color }]} />
                <CText variant="title" style={{ color: planCfg.color }}>{planCfg.label}</CText>
              </View>
              {plan !== 'free' && (
                <CText variant="micro" tone="sub" style={{ marginTop: 4 }}>
                  {freezes} streak freeze{freezes !== 1 ? 's' : ''} remaining
                </CText>
              )}
            </View>
            {plan === 'free' && (
              <TouchableOpacity
                style={[s.upgradeBtn, { backgroundColor: colors.primary }]}
                onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})}
              >
                <Ionicons name="rocket-outline" size={14} color="#fff" />
                <CText variant="micro" style={{ color: '#fff', fontWeight: '700' }}>Upgrade</CText>
              </TouchableOpacity>
            )}
          </View>
        </Surface>

        {/* 5 ── Personal records ──────────────────────────────────────────── */}
        {records && records.length > 0 && (
          <Surface layer="bg1" rounded="xl" border style={s.card}>
            <CText variant="sectionLabel" tone="muted" style={{ marginBottom: spacing[3] }}>Personal Records</CText>
            <View style={s.recordsGrid}>
              {records.slice(0, 3).map((r: any, i: number) => {
                const meta = RECORD_META[r.record_type] ?? { label: r.record_type, icon: 'ribbon-outline', unit: '' };
                return (
                  <View key={i} style={[s.recordTile, { backgroundColor: colors.bg2, borderColor: colors.strokeSubtle }]}>
                    <Ionicons name={meta.icon as any} size={18} color={colors.primary} />
                    <CText variant="title" style={{ marginTop: spacing[1] }}>{Math.round(r.value)}</CText>
                    <CText variant="micro" tone="muted">{meta.unit}</CText>
                    <CText variant="micro" tone="sub" style={{ marginTop: 2, textAlign: 'center' }}>{meta.label}</CText>
                  </View>
                );
              })}
            </View>
          </Surface>
        )}

        {/* 6 ── CI sparkline ──────────────────────────────────────────────── */}
        {snapshots.length > 1 && (
          <Surface layer="bg1" rounded="xl" border style={s.card}>
            <View style={s.sparkHeader}>
              <View>
                <CText variant="sectionLabel" tone="muted">Consistency trend</CText>
                <CText variant="micro" tone="sub">Last 7 days</CText>
              </View>
              <View style={[s.pill, { backgroundColor: trendColor + '22' }]}>
                <Ionicons
                  name={ciTrend === 'up' ? 'trending-up' : ciTrend === 'down' ? 'trending-down' : 'remove'}
                  size={12} color={trendColor}
                />
                <CText variant="micro" style={{ color: trendColor }}>
                  {ciTrend === 'up' ? 'Improving' : ciTrend === 'down' ? 'Declining' : 'Stable'}
                </CText>
              </View>
            </View>
            <View style={s.sparkRow}>
              {snapshots.map((score, i) => {
                const h = Math.max(8, ((score - ciMin) / ciRange) * 48);
                return (
                  <View key={i} style={s.sparkCol}>
                    <View style={[s.sparkTrack, { backgroundColor: colors.bg2 }]}>
                      <View style={[s.sparkBar, { height: h, backgroundColor: trendColor }]} />
                    </View>
                    <CText variant="micro" tone="muted">{Math.round(score)}</CText>
                  </View>
                );
              })}
            </View>
          </Surface>
        )}

        {/* 7 ── Achievements ──────────────────────────────────────────────── */}
        {achievements.length > 0 && (
          <Surface layer="bg1" rounded="xl" border style={s.card}>
            <CText variant="sectionLabel" tone="muted" style={{ marginBottom: spacing[3] }}>Achievements</CText>
            <View style={s.badgesGrid}>
              {achievements.map((a) => (
                <View key={a.key} style={s.shieldWrap}>
                  <LinearGradient
                    colors={[a.color + '44', a.color + '18']}
                    style={[s.shieldBody, { borderColor: a.color + '66' }]}
                  >
                    <View style={[s.shieldIcon, { backgroundColor: a.color + '22' }]}>
                      <Ionicons name={a.icon as any} size={20} color={a.color} />
                    </View>
                    <CText variant="micro" style={{ color: a.color, fontWeight: '700', textAlign: 'center', marginTop: spacing[1] }}>{a.label}</CText>
                  </LinearGradient>
                  <View style={[s.shieldPoint, { borderTopColor: a.color + '44' }]} />
                </View>
              ))}
            </View>
          </Surface>
        )}

        {/* 8 ── Settings menu ─────────────────────────────────────────────── */}
        <Surface layer="bg1" rounded="xl" border style={s.card}>
          {([
            { label: 'Edit Profile',    icon: 'person-outline',       action: () => {} },
            { label: 'Notifications',   icon: 'notifications-outline', action: () => nav.navigate('Settings') },
            { label: 'Theme',           icon: 'color-palette-outline', action: () => nav.navigate('Settings') },
          ] as const).map((item, i, arr) => (
            <TouchableOpacity
              key={item.label}
              style={[s.menuItem, i < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.strokeSubtle }]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                item.action();
              }}
            >
              <View style={s.menuLeft}>
                <View style={[s.menuIcon, { backgroundColor: colors.bg2 }]}>
                  <Ionicons name={item.icon as any} size={19} color={colors.text} />
                </View>
                <CText variant="body">{item.label}</CText>
              </View>
              <Ionicons name="chevron-forward" size={17} color={colors.textMuted} />
            </TouchableOpacity>
          ))}
        </Surface>

        {/* Sign out */}
        <TouchableOpacity
          style={[s.logoutBtn, { backgroundColor: colors.red + '15', borderColor: colors.red + '30' }]}
          onPress={handleLogout}
        >
          <Ionicons name="log-out-outline" size={19} color={colors.red} />
          <CText variant="body" style={{ color: colors.red }}>Sign Out</CText>
        </TouchableOpacity>

        <View style={{ alignItems: 'center' }}>
          <CText variant="micro" tone="muted">Consistency App v2.0</CText>
        </View>

      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root:       { flex: 1 },
  scroll:     { paddingHorizontal: spacing[5], gap: spacing[4] },
  card:       { padding: spacing[5], overflow: 'hidden' },

  // Hero
  heroRow:    { flexDirection: 'row', alignItems: 'center', gap: spacing[4] },
  avatar:     { width: 68, height: 68, alignItems: 'center', justifyContent: 'center' },
  badgeRow:   { flexDirection: 'row', gap: spacing[2], marginTop: spacing[2], flexWrap: 'wrap' },
  pill:       { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },

  // Goal
  row:        { flexDirection: 'row', alignItems: 'flex-start', gap: spacing[3] },
  iconCircle: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  divider:    { height: 1, marginVertical: spacing[4] },

  // Stats
  statsGrid:  { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[3] },
  statCard:   { width: '30.5%', padding: spacing[3], alignItems: 'center' },
  statIcon:   { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },

  // Plan
  planRow:    { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  planBadge:  { flexDirection: 'row', alignItems: 'center', gap: spacing[2], marginTop: 4 },
  planDot:    { width: 8, height: 8, borderRadius: 4 },
  upgradeBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999 },

  // Records
  recordsGrid: { flexDirection: 'row', gap: spacing[3] },
  recordTile:  { flex: 1, borderWidth: 1, borderRadius: 14, padding: spacing[3], alignItems: 'center' },

  // Sparkline
  sparkHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: spacing[4] },
  sparkRow:    { flexDirection: 'row', alignItems: 'flex-end', gap: spacing[2] },
  sparkCol:    { flex: 1, alignItems: 'center', gap: 4 },
  sparkTrack:  { width: '100%', height: 56, borderRadius: 6, justifyContent: 'flex-end', overflow: 'hidden' },
  sparkBar:    { width: '100%', borderRadius: 6, minHeight: 8 },

  // Achievements
  badgesGrid:  { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[3] },
  shieldWrap:  { width: '30%', alignItems: 'center' },
  shieldBody:  { width: '100%', borderWidth: 1.5, borderBottomWidth: 0, borderTopLeftRadius: 12, borderTopRightRadius: 12, paddingVertical: spacing[3], paddingHorizontal: spacing[2], alignItems: 'center' },
  shieldIcon:  { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  shieldPoint: { width: 0, height: 0, borderLeftWidth: 24, borderRightWidth: 24, borderTopWidth: 14, borderLeftColor: 'transparent', borderRightColor: 'transparent' },

  // Menu
  menuItem:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing[4] },
  menuLeft:   { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  menuIcon:   { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  logoutBtn:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing[2], paddingVertical: spacing[4], borderRadius: 12, borderWidth: 1 },
});
