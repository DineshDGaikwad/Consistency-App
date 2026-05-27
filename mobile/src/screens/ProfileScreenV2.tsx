import { useRef, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View, TouchableOpacity, Animated, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/store/ThemeContext';
import { useAuthStore } from '@/store/useAuthStore';
import { useDashboard } from '@/features/tasks/hooks/useTasks';
import { spacing } from '@/constants/theme';
import { Surface } from '@/components/primitives/Surface';
import { CText } from '@/components/primitives/CText';

const { width } = Dimensions.get('window');
const H_PAD  = spacing[5];
const STAT_W = (width - H_PAD * 2 - spacing[3] * 2) / 3;

export function ProfileScreenV2() {
  const { colors } = useTheme();
  const insets     = useSafeAreaInsets();
  const nav        = useNavigation<any>();
  const user       = useAuthStore((s) => s.user);
  const logout     = useAuthStore((s) => s.logout);
  const { data, isLoading } = useDashboard();

  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const [selectedAchievement, setSelectedAchievement] = useState<string | null>(null);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const streak        = data?.streak ?? 0;
  const level         = data?.level ?? 1;
  const totalXP       = data?.xp ?? 0;
  const completions   = data?.total_completions ?? 0;
  const consistency   = Math.round(data?.consistency_index ?? 0);
  const longestStreak = data?.longest_streak ?? 0;
  const coins         = data?.coins ?? 0;

  // Profile completeness
  const profileFields = [
    !!user?.name,
    !!user?.email,
    !!user?.email_verified,
    streak > 0,
    completions > 0,
  ];
  const profilePct = Math.round((profileFields.filter(Boolean).length / profileFields.length) * 100);

  const archetype =
    consistency >= 80 ? { label: 'Consistency Master',  desc: 'Elite-level discipline.' } :
    consistency >= 60 ? { label: 'Steady Performer',    desc: 'Strong reliable habits.' } :
    consistency >= 40 ? { label: 'Building Momentum',   desc: 'Discipline in progress.' } :
                        { label: 'Getting Started',     desc: 'Every rep counts.' };

  // Only meaningful, distinct stats — 3 per row
  const STATS = [
    { label: 'Streak',  value: `${streak}d`,     icon: 'flame',            color: colors.warning  },
    { label: 'Best',    value: `${longestStreak}d`, icon: 'trophy',         color: colors.yellow   },
    { label: 'Done',    value: `${completions}`,  icon: 'checkmark-circle', color: colors.success  },
    { label: 'Level',   value: `${level}`,        icon: 'star',             color: colors.primary  },
    { label: 'Coins',   value: `${coins}`,        icon: 'logo-bitcoin',     color: colors.warning  },
    { label: 'CI',      value: `${consistency}`,  icon: 'pulse-outline',    color: colors.primary2 },
  ] as const;

  const ACHIEVEMENTS = [
    { key: 'first',  label: 'First Win',     icon: 'trophy',           color: colors.yellow,   earned: completions >= 1,    desc: 'Complete your first task' },
    { key: 's3',     label: '3-Day',         icon: 'flame',            color: colors.warning,  earned: streak >= 3,         desc: 'Maintain a 3-day streak' },
    { key: 's7',     label: 'Week',          icon: 'shield-checkmark', color: colors.primary,  earned: longestStreak >= 7,  desc: 'Reach a 7-day streak' },
    { key: 'l2',     label: 'Level 2',       icon: 'star',             color: colors.primary2, earned: level >= 2,          desc: 'Reach level 2' },
    { key: 'c10',    label: '10 Done',       icon: 'checkmark-circle', color: colors.success,  earned: completions >= 10,   desc: 'Complete 10 tasks total' },
    { key: 's30',    label: '30-Day',        icon: 'medal',            color: colors.yellow,   earned: longestStreak >= 30, desc: 'Reach a 30-day streak' },
    { key: 'ci80',   label: 'CI Pro',        icon: 'pulse',            color: colors.primary,  earned: consistency >= 80,   desc: 'Reach 80 consistency score' },
    { key: 'c50',    label: '50 Done',       icon: 'ribbon',           color: colors.success,  earned: completions >= 50,   desc: 'Complete 50 tasks total' },
  ] as const;

  const animStyle = { opacity: fadeAnim, transform: [{ translateY: slideAnim }] };

  if (isLoading && !data) {
    return (
      <View style={[s.root, { backgroundColor: colors.bg0, justifyContent: 'center', alignItems: 'center' }]}>
        <CText variant="body" tone="muted">Loading…</CText>
      </View>
    );
  }

  return (
    <View style={[s.root, { backgroundColor: colors.bg0 }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[s.scroll, { paddingTop: insets.top + spacing[4], paddingBottom: insets.bottom + 100 }]}
      >

        {/* ── Hero ── */}
        <Animated.View style={animStyle}>
          <Surface layer="bg1" rounded="xl" border style={s.card}>
            <LinearGradient colors={[colors.primary + '18', 'transparent']} style={StyleSheet.absoluteFill} />
            <View style={s.heroRow}>
              <View>
                <Surface layer="bg2" rounded="full" border style={s.avatar}>
                  <Ionicons name="person" size={32} color={colors.primary} />
                </Surface>
                <View style={[s.levelBadge, { backgroundColor: colors.warning }]}>
                  <CText variant="micro" style={{ color: '#fff', fontWeight: '700' }}>{level}</CText>
                </View>
              </View>
              <View style={{ flex: 1 }}>
                <CText variant="title">{user?.name ?? 'Athlete'}</CText>
                <CText variant="caption" tone="sub" style={{ marginTop: 2 }}>{user?.email ?? ''}</CText>
                <View style={s.badgeRow}>
                  {user?.email_verified && (
                    <View style={[s.pill, { backgroundColor: colors.primaryWash }]}>
                      <Ionicons name="shield-checkmark" size={11} color={colors.primary} />
                      <CText variant="micro" tone="primary">Verified</CText>
                    </View>
                  )}
                  <View style={[s.pill, { backgroundColor: colors.successDim }]}>
                    <Ionicons name="pulse-outline" size={11} color={colors.success} />
                    <CText variant="micro" style={{ color: colors.success }}>CI {consistency}</CText>
                  </View>
                </View>
              </View>
            </View>

            {/* Profile completeness */}
            <View style={{ marginTop: spacing[4] }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing[1] }}>
                <CText variant="micro" tone="muted">Profile complete</CText>
                <CText variant="micro" style={{ color: colors.primary, fontWeight: '800' }}>{profilePct}%</CText>
              </View>
              <View style={[s.progressTrack, { backgroundColor: colors.bg2 }]}>
                <LinearGradient
                  colors={[colors.primary, colors.primary2]}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                  style={[s.progressFill, { width: `${profilePct}%` }]}
                />
              </View>
            </View>
          </Surface>
        </Animated.View>

        {/* ── Stats — 3 per row ── */}
        <Animated.View style={[animStyle, s.statsGrid]}>
          {STATS.map((stat, i) => (
            <Surface key={i} layer="bg1" rounded="lg" border style={s.statCard}>
              <LinearGradient colors={[stat.color + '18', 'transparent']} style={StyleSheet.absoluteFill} />
              <View style={[s.statIcon, { backgroundColor: stat.color + '22' }]}>
                <Ionicons name={stat.icon as any} size={16} color={stat.color} />
              </View>
              <CText variant="title" style={{ marginTop: spacing[2], color: stat.color }}>{stat.value}</CText>
              <CText variant="micro" tone="muted">{stat.label}</CText>
            </Surface>
          ))}
        </Animated.View>

        {/* ── Archetype ── */}
        <Animated.View style={animStyle}>
          <Surface layer="bg1" rounded="xl" border style={s.card}>
            <LinearGradient colors={[colors.primary + '12', 'transparent']} style={StyleSheet.absoluteFill} />
            <View style={s.row}>
              <View style={[s.iconCircle, { backgroundColor: colors.primaryWash }]}>
                <Ionicons name="sparkles-outline" size={22} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <CText variant="micro" tone="muted">Archetype</CText>
                <CText variant="title" style={{ marginTop: 2 }}>{archetype.label}</CText>
                <CText variant="caption" tone="sub" style={{ marginTop: 2 }}>{archetype.desc}</CText>
              </View>
            </View>
          </Surface>
        </Animated.View>

        {/* ── Achievements — horizontal scroll, tap for description ── */}
        <Animated.View style={animStyle}>
          <Surface layer="bg1" rounded="xl" border style={s.card}>
            <CText variant="sectionLabel" tone="muted" style={{ marginBottom: spacing[3] }}>Achievements</CText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.achieveScroll}>
              {ACHIEVEMENTS.map((a) => (
                <TouchableOpacity
                  key={a.key}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                    setSelectedAchievement(selectedAchievement === a.key ? null : a.key);
                  }}
                  style={[
                    s.achieveItem,
                    {
                      backgroundColor: a.earned ? a.color + '18' : colors.bg2,
                      borderColor: a.earned ? a.color + '55' : colors.strokeSubtle,
                      borderWidth: selectedAchievement === a.key ? 2 : 1,
                    },
                  ]}
                >
                  <View style={[s.achieveIcon, { backgroundColor: a.earned ? a.color + '22' : colors.bg2 }]}>
                    <Ionicons name={a.icon as any} size={20} color={a.earned ? a.color : colors.textMuted} />
                  </View>
                  <CText variant="micro" style={{ color: a.earned ? a.color : colors.textMuted, fontWeight: '700', marginTop: spacing[2], textAlign: 'center' }}>
                    {a.label}
                  </CText>
                  {!a.earned && (
                    <View style={[s.lockBadge, { backgroundColor: colors.bg2 }]}>
                      <Ionicons name="lock-closed" size={8} color={colors.textMuted} />
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
            {selectedAchievement && (() => {
              const a = ACHIEVEMENTS.find(x => x.key === selectedAchievement);
              if (!a) return null;
              return (
                <View style={[s.achieveDesc, { backgroundColor: colors.bg2, borderColor: colors.strokeSubtle }]}>
                  <Ionicons name={a.icon as any} size={14} color={a.earned ? a.color : colors.textMuted} />
                  <CText variant="caption" style={{ flex: 1, color: a.earned ? a.color : colors.textMuted }}>{a.desc}</CText>
                  {a.earned && <Ionicons name="checkmark-circle" size={14} color={a.color} />}
                </View>
              );
            })()}
          </Surface>
        </Animated.View>

        {/* ── Settings ── */}
        <Animated.View style={animStyle}>
          <TouchableOpacity
            style={[s.settingsBtn, { backgroundColor: colors.bg1, borderColor: colors.strokeSubtle }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              nav.navigate('Settings');
            }}
          >
            <View style={[s.settingsIcon, { backgroundColor: colors.primaryWash }]}>
              <Ionicons name="settings-outline" size={20} color={colors.primary} />
            </View>
            <CText variant="body" style={{ flex: 1 }}>Settings</CText>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </Animated.View>

        {/* ── Sign Out ── */}
        <Animated.View style={animStyle}>
          <TouchableOpacity
            style={[s.logoutBtn, { backgroundColor: colors.red + '18', borderColor: colors.red + '44' }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
              logout();
            }}
          >
            <Ionicons name="log-out-outline" size={20} color={colors.red} />
            <CText variant="body" style={{ color: colors.red, fontWeight: '600' }}>Sign Out</CText>
          </TouchableOpacity>
        </Animated.View>

        <View style={{ alignItems: 'center', marginTop: spacing[2] }}>
          <CText variant="micro" tone="muted">Consistency App v2.0</CText>
        </View>

      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root:   { flex: 1 },
  scroll: { paddingHorizontal: H_PAD, gap: spacing[4] },
  card:   { padding: spacing[5], overflow: 'hidden' },

  heroRow:    { flexDirection: 'row', alignItems: 'center', gap: spacing[4] },
  avatar:     { width: 68, height: 68, alignItems: 'center', justifyContent: 'center' },
  levelBadge: { position: 'absolute', top: -4, right: -4, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  badgeRow:   { flexDirection: 'row', gap: spacing[2], marginTop: spacing[2], flexWrap: 'wrap' },
  pill:       { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },

  progressTrack: { height: 6, borderRadius: 3, overflow: 'hidden' },
  progressFill:  { height: '100%', borderRadius: 3 },

  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[3] },
  statCard:  { width: STAT_W, padding: spacing[3], alignItems: 'center', overflow: 'hidden' },
  statIcon:  { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },

  row:        { flexDirection: 'row', alignItems: 'flex-start', gap: spacing[4] },
  iconCircle: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },

  achieveScroll: { gap: spacing[3], paddingRight: spacing[2] },
  achieveItem:   { width: 72, borderRadius: 14, paddingVertical: spacing[3], paddingHorizontal: spacing[2], alignItems: 'center', position: 'relative' },
  achieveIcon:   { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  lockBadge:     { position: 'absolute', top: 4, right: 4, width: 14, height: 14, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  achieveDesc:   { flexDirection: 'row', alignItems: 'center', gap: spacing[2], borderWidth: 1, borderRadius: 10, padding: spacing[3], marginTop: spacing[3] },

  settingsBtn:  { flexDirection: 'row', alignItems: 'center', gap: spacing[3], padding: spacing[4], borderRadius: 16, borderWidth: 1 },
  settingsIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },

  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing[3], paddingVertical: spacing[4], borderRadius: 16, borderWidth: 1.5 },
});
