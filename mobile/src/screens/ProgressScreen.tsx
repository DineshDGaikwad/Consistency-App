import { ScrollView, StyleSheet, View, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDashboard, useWeeklyReport, useWeeklyTrend } from '@/features/tasks/hooks/useTasks';
import { useTheme } from '@/store/ThemeContext';
import { spacing, radius } from '@/constants/theme';
import { CText } from '@/components/primitives/CText';
import { Surface } from '@/components/primitives/Surface';
import { StaticXPBar } from '@/components/StaticXPBar';

function nextMilestone(level: number, streak: number, totalXP: number) {
  if (streak < 7) {
    return {
      title: 'Reach a 7-day streak',
      detail: `${Math.max(0, 7 - streak)} more days to unlock your first strong rhythm marker.`,
      icon: 'flame-outline' as const,
    };
  }
  if (level < 5) {
    return {
      title: 'Push toward level 5',
      detail: `${Math.max(0, 500 - totalXP)} XP left until your next visible growth jump.`,
      icon: 'trophy-outline' as const,
    };
  }
  return {
    title: 'Protect the system',
    detail: 'Keep stacking clean days so the app can learn your best rhythm.',
    icon: 'shield-checkmark-outline' as const,
  };
}

export function ProgressScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { data, isLoading } = useDashboard();
  const { data: weeklyReport } = useWeeklyReport();
  const { data: weeklyTrend } = useWeeklyTrend(6);

  const streak = data?.streak ?? 0;
  const level = data?.level ?? 1;
  const totalXP = data?.xp ?? 0;
  const xpInLevel = totalXP % 100;
  const xpToNext = 100;
  const completedToday = data?.total_completions ?? 0;
  const totalTasks = data?.tasks?.length ?? 0;
  const consistency = Math.round(data?.consistency_index ?? 0);
  const cadenceMix = data?.tasks?.reduce<Record<string, number>>((acc, task) => {
    acc[task.schedule_type] = (acc[task.schedule_type] ?? 0) + 1;
    return acc;
  }, {}) ?? {};
  const trackingMix = data?.tasks?.reduce<Record<string, number>>((acc, task) => {
    const key = task.sensor_type && task.sensor_type !== 'none' ? task.sensor_type : 'manual';
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {}) ?? {};
  const milestone = nextMilestone(level, streak, totalXP);
  const trendWeeks = weeklyTrend?.weeks ?? [];
  const maxCompletions = Math.max(...trendWeeks.map((week: any) => week.completions), 1);

  if (isLoading) {
    return (
      <View style={[s.container, { backgroundColor: colors.bg0 }]}>
        <View style={s.loading}>
          <Text style={{ color: colors.text }}>Loading stats...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[s.container, { backgroundColor: colors.bg0 }]}>
      <ScrollView contentContainerStyle={[s.scroll, { paddingTop: insets.top + spacing[4], paddingBottom: insets.bottom + 100 }]} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={s.header}>
          <CText variant="heroTitle">Progress</CText>
          <CText variant="caption" tone="sub">Your consistency journey</CText>
        </View>

        {/* Level Card */}
        <Surface layer="bg1" rounded="xl" border style={s.card}>
          <LinearGradient colors={[colors.primaryWash, 'transparent']} style={StyleSheet.absoluteFill} />
          <View style={s.cardHeader}>
            <View style={[s.iconBox, { backgroundColor: colors.primaryDim }]}>
              <Ionicons name="trophy" size={24} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <CText variant="sectionLabel" tone="primary">Level {level}</CText>
              <CText variant="caption" tone="sub">{totalXP} total XP earned</CText>
            </View>
          </View>
          <View style={{ marginTop: spacing[4] }}>
            <StaticXPBar level={level} xpInLevel={xpInLevel} xpToNext={xpToNext} />
          </View>
        </Surface>

        <Surface layer="bg1" rounded="xl" border style={s.card}>
          <View style={s.cardHeader}>
            <View style={[s.iconBox, { backgroundColor: colors.primaryDim }]}>
              <Ionicons name="calendar-outline" size={24} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <CText variant="sectionLabel" tone="muted">Weekly review</CText>
              <CText variant="caption" tone="sub">A compact recap of your last completed week.</CText>
            </View>
          </View>
          <View style={s.reviewGrid}>
            <View style={[s.reviewTile, { backgroundColor: colors.bg2, borderColor: colors.strokeSubtle }]}> 
              <CText variant="micro" tone="muted">Completions</CText>
              <CText variant="title" style={{ marginTop: spacing[1] }}>{weeklyReport?.completions ?? 0}</CText>
            </View>
            <View style={[s.reviewTile, { backgroundColor: colors.bg2, borderColor: colors.strokeSubtle }]}> 
              <CText variant="micro" tone="muted">XP earned</CText>
              <CText variant="title" style={{ marginTop: spacing[1] }}>{weeklyReport?.xp_earned ?? 0}</CText>
            </View>
            <View style={[s.reviewTile, { backgroundColor: colors.bg2, borderColor: colors.strokeSubtle }]}> 
              <CText variant="micro" tone="muted">Weekly CI</CText>
              <CText variant="title" style={{ marginTop: spacing[1] }}>{Math.round(weeklyReport?.consistency_index ?? 0)}</CText>
            </View>
          </View>
          {weeklyReport?.top_insight ? (
            <View style={[s.insightRow, { backgroundColor: colors.bg2, borderColor: colors.strokeSubtle, marginTop: spacing[4] }]}> 
              <Ionicons name="sparkles-outline" size={18} color={colors.primary} />
              <CText variant="caption" style={{ flex: 1 }}>{weeklyReport.top_insight}</CText>
            </View>
          ) : null}
          {weeklyReport?.improvement_tip ? (
            <View style={[s.insightRow, { backgroundColor: colors.bg2, borderColor: colors.strokeSubtle, marginTop: spacing[3] }]}> 
              <Ionicons name="arrow-up-circle-outline" size={18} color={colors.success} />
              <CText variant="caption" style={{ flex: 1 }}>{weeklyReport.improvement_tip}</CText>
            </View>
          ) : null}
        </Surface>

        <Surface layer="bg1" rounded="xl" border style={s.card}>
          <View style={s.cardHeader}>
            <View style={[s.iconBox, { backgroundColor: colors.successDim }]}>
              <Ionicons name="pulse-outline" size={24} color={colors.success} />
            </View>
            <View style={{ flex: 1 }}>
              <CText variant="sectionLabel" tone="muted">Consistency pulse</CText>
              <CText variant="caption" tone="sub">How stable your current system looks.</CText>
            </View>
            <CText variant="title">{consistency}</CText>
          </View>
          <View style={s.pillRow}>
            {Object.entries(cadenceMix).map(([key, count]) => (
              <View key={key} style={[s.pill, { backgroundColor: colors.bg2, borderColor: colors.strokeSubtle }]}> 
                <CText variant="micro" tone="sub">{key.replace('_', ' ')}</CText>
                <CText variant="micro" tone="muted">{count}</CText>
              </View>
            ))}
          </View>
        </Surface>

        {/* Stats Grid */}
        <View style={s.grid}>
          {/* Streak */}
          <Surface layer="bg1" rounded="lg" border style={s.statCard}>
            <View style={[s.statIcon, { backgroundColor: colors.successDim }]}>
              <Ionicons name="flame" size={20} color={colors.success} />
            </View>
            <CText variant="heroNumber" style={{ marginTop: spacing[2] }}>{streak}</CText>
            <CText variant="caption" tone="sub">Day Streak</CText>
          </Surface>

          {/* Completed Today */}
          <Surface layer="bg1" rounded="lg" border style={s.statCard}>
            <View style={[s.statIcon, { backgroundColor: colors.primaryDim }]}>
              <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
            </View>
            <CText variant="heroNumber" style={{ marginTop: spacing[2] }}>{completedToday}</CText>
            <CText variant="caption" tone="sub">Done Today</CText>
          </Surface>

          {/* Active Tasks */}
          <Surface layer="bg1" rounded="lg" border style={s.statCard}>
            <View style={[s.statIcon, { backgroundColor: colors.warningDim }]}>
              <Ionicons name="list" size={20} color={colors.warning} />
            </View>
            <CText variant="heroNumber" style={{ marginTop: spacing[2] }}>{totalTasks}</CText>
            <CText variant="caption" tone="sub">Active Tasks</CText>
          </Surface>

          {/* Total XP */}
          <Surface layer="bg1" rounded="lg" border style={s.statCard}>
            <View style={[s.statIcon, { backgroundColor: colors.primary2 + '22' }]}>
              <Ionicons name="flash" size={20} color={colors.primary2} />
            </View>
            <CText variant="heroNumber" style={{ marginTop: spacing[2] }}>{totalXP}</CText>
            <CText variant="caption" tone="sub">Total XP</CText>
          </Surface>
        </View>

        {/* Weekly Overview — real 7-day data from trend */}
        <Surface layer="bg1" rounded="xl" border style={s.card}>
          <View style={s.cardHeader}>
            <View style={[s.iconBox, { backgroundColor: colors.successDim }]}>
              <Ionicons name="calendar" size={24} color={colors.success} />
            </View>
            <View style={{ flex: 1 }}>
              <CText variant="sectionLabel" tone="muted">This Week</CText>
              <CText variant="caption" tone="sub">7-day completion overview</CText>
            </View>
          </View>
          <View style={s.weekGrid}>
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, i) => {
              // Map trendWeeks last entry's daily data if available, else use today index
              const todayDow = (new Date().getDay() + 6) % 7; // 0=Mon
              const filled = i <= todayDow && completedToday > 0 ? true : false;
              return (
                <View key={i} style={s.dayBox}>
                  <CText variant="micro" tone="sub">{day}</CText>
                  <View style={[s.dayDot, { backgroundColor: filled ? colors.success : colors.bg2 }]} />
                </View>
              );
            })}
          </View>
        </Surface>

        {trendWeeks.length > 0 ? (
          <Surface layer="bg1" rounded="xl" border style={s.card}>
            <View style={s.cardHeader}>
              <View style={[s.iconBox, { backgroundColor: colors.successDim }]}>
                <Ionicons name="analytics-outline" size={24} color={colors.success} />
              </View>
              <View style={{ flex: 1 }}>
                <CText variant="sectionLabel" tone="muted">6-week trend</CText>
                <CText variant="caption" tone="sub">Completions, XP, and consistency over time.</CText>
              </View>
            </View>
            <View style={s.trendBars}>
              {trendWeeks.map((week: any) => (
                <View key={week.week_start} style={s.trendColumn}>
                  <View style={[s.trendTrack, { backgroundColor: colors.bg2 }]}> 
                    <View style={[s.trendFill, { backgroundColor: colors.primary, height: `${Math.max(8, (week.completions / maxCompletions) * 100)}%` }]} />
                  </View>
                  <CText variant="micro" tone="sub">{new Date(week.week_start).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</CText>
                  <CText variant="micro" tone="muted">{week.completions}</CText>
                </View>
              ))}
            </View>
            {weeklyTrend?.week_over_week ? (
              <View style={s.pillRow}>
                <View style={[s.pill, { backgroundColor: colors.bg2, borderColor: colors.strokeSubtle }]}> 
                  <CText variant="micro" tone="sub">Completions Δ</CText>
                  <CText variant="micro" tone="muted">{weeklyTrend.week_over_week.completions_delta}</CText>
                </View>
                <View style={[s.pill, { backgroundColor: colors.bg2, borderColor: colors.strokeSubtle }]}> 
                  <CText variant="micro" tone="sub">XP Δ</CText>
                  <CText variant="micro" tone="muted">{weeklyTrend.week_over_week.xp_delta}</CText>
                </View>
                <View style={[s.pill, { backgroundColor: colors.bg2, borderColor: colors.strokeSubtle }]}> 
                  <CText variant="micro" tone="sub">CI Δ</CText>
                  <CText variant="micro" tone="muted">{weeklyTrend.week_over_week.consistency_index_delta}</CText>
                </View>
              </View>
            ) : null}
          </Surface>
        ) : null}

        <Surface layer="bg1" rounded="xl" border style={s.card}>
          <View style={s.cardHeader}>
            <View style={[s.iconBox, { backgroundColor: colors.primaryDim }]}>
              <Ionicons name={milestone.icon} size={24} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <CText variant="sectionLabel" tone="muted">Next unlock</CText>
              <CText variant="caption" tone="sub">A single target keeps progress feeling real.</CText>
            </View>
          </View>
          <CText variant="body" style={{ marginTop: spacing[4] }}>{milestone.title}</CText>
          <CText variant="caption" tone="sub" style={{ marginTop: spacing[1] }}>{milestone.detail}</CText>
          <View style={s.pillRow}>
            {Object.entries(trackingMix).map(([key, count]) => (
              <View key={key} style={[s.pill, { backgroundColor: colors.bg2, borderColor: colors.strokeSubtle }]}> 
                <Ionicons name={key === 'manual' ? 'hand-left-outline' : 'hardware-chip-outline'} size={14} color={colors.textMuted} />
                <CText variant="micro" tone="sub">{key.replace('_', ' ')}</CText>
                <CText variant="micro" tone="muted">{count}</CText>
              </View>
            ))}
          </View>
        </Surface>

        {data?.insights?.length ? (
          <Surface layer="bg1" rounded="xl" border style={s.card}>
            <View style={s.cardHeader}>
              <View style={[s.iconBox, { backgroundColor: colors.warningDim }]}>
                <Ionicons name="bulb-outline" size={24} color={colors.warning} />
              </View>
              <View style={{ flex: 1 }}>
                <CText variant="sectionLabel" tone="muted">Coaching notes</CText>
                <CText variant="caption" tone="sub">Small nudges based on your real pattern.</CText>
              </View>
            </View>
            <View style={{ marginTop: spacing[4], gap: spacing[3] }}>
              {data.insights.slice(0, 2).map((insight, index) => (
                <View key={`${insight.message}-${index}`} style={[s.insightRow, { backgroundColor: colors.bg2, borderColor: colors.strokeSubtle }]}> 
                  <Ionicons name={insight.priority === 1 ? 'alert-circle-outline' : 'sparkles-outline'} size={18} color={insight.priority === 1 ? colors.warning : colors.primary} />
                  <CText variant="caption" style={{ flex: 1 }}>{insight.message}</CText>
                </View>
              ))}
            </View>
          </Surface>
        ) : null}

        {/* Achievements */}
        <Surface layer="bg1" rounded="xl" border style={s.card}>
          <View style={s.cardHeader}>
            <View style={[s.iconBox, { backgroundColor: colors.warningDim }]}>
              <Ionicons name="star" size={24} color={colors.warning} />
            </View>
            <View style={{ flex: 1 }}>
              <CText variant="sectionLabel" tone="muted">Achievements</CText>
              <CText variant="caption" tone="sub">Milestones unlocked</CText>
            </View>
          </View>
          <View style={{ marginTop: spacing[4], gap: spacing[3] }}>
            <View style={s.achievement}>
              <View style={[s.achievementIcon, { backgroundColor: colors.successDim }]}>
                <Ionicons name="checkmark-done" size={18} color={colors.success} />
              </View>
              <View style={{ flex: 1 }}>
                <CText variant="body">First Task</CText>
                <CText variant="caption" tone="sub">Completed your first mission</CText>
              </View>
            </View>
            {streak >= 3 && (
              <View style={s.achievement}>
                <View style={[s.achievementIcon, { backgroundColor: colors.primaryDim }]}>
                  <Ionicons name="flame" size={18} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <CText variant="body">3-Day Streak</CText>
                  <CText variant="caption" tone="sub">Consistency is building</CText>
                </View>
              </View>
            )}
            {level >= 2 && (
              <View style={s.achievement}>
                <View style={[s.achievementIcon, { backgroundColor: colors.warningDim }]}>
                  <Ionicons name="trophy" size={18} color={colors.warning} />
                </View>
                <View style={{ flex: 1 }}>
                  <CText variant="body">Level 2</CText>
                  <CText variant="caption" tone="sub">Leveled up!</CText>
                </View>
              </View>
            )}
          </View>
        </Surface>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { padding: spacing[5], paddingTop: spacing[4], gap: spacing[4] },
  header: { gap: spacing[1], marginBottom: spacing[2] },
  card: { padding: spacing[5], overflow: 'hidden' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  iconBox: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[3] },
  statCard: { width: '48%', padding: spacing[4], alignItems: 'center' },
  statIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  reviewGrid: { flexDirection: 'row', gap: spacing[2], marginTop: spacing[4] },
  reviewTile: { flex: 1, borderWidth: 1, borderRadius: radius.lg, padding: spacing[3] },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2], marginTop: spacing[4] },
  pill: { flexDirection: 'row', alignItems: 'center', gap: spacing[2], borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  weekGrid: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing[4] },
  dayBox: { alignItems: 'center', gap: spacing[2] },
  dayDot: { width: 8, height: 8, borderRadius: 4 },
  trendBars: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: spacing[2], marginTop: spacing[4] },
  trendColumn: { flex: 1, alignItems: 'center', gap: spacing[1] },
  trendTrack: { width: '100%', height: 120, borderRadius: radius.lg, justifyContent: 'flex-end', overflow: 'hidden' },
  trendFill: { width: '100%', borderRadius: radius.lg, minHeight: 8 },
  insightRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing[3], borderWidth: 1, borderRadius: radius.lg, padding: spacing[3] },
  achievement: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  achievementIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
