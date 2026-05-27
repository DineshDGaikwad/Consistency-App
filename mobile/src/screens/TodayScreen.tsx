import { useMemo, useState } from 'react';
import { RefreshControl, SectionList, StyleSheet, View, TouchableOpacity, Text, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDashboard, useCompleteTask } from '@/features/tasks/hooks/useTasks';
import { useAuthStore } from '@/store/useAuthStore';
import { useSessionUIStore } from '@/store/useSessionUIStore';
import { useTheme } from '@/store/ThemeContext';
import { useMotionTracker } from '@/hooks/useMotionTracker';
import { radius, spacing } from '@/constants/theme';
import { CText } from '@/components/primitives/CText';
import { Surface } from '@/components/primitives/Surface';
import { TaskCard } from '@/components/TaskCard';
import { StaticProgressRing } from '@/components/StaticProgressRing';
import { StaticXPBar } from '@/components/StaticXPBar';
import { SimpleToast } from '@/components/SimpleToast';
import type { Task } from '@/features/tasks/types';
import { ROUTINE_BUNDLES, getRoutineBundle, getBundlesForGoals } from '@/features/tasks/routines';
import { authApi } from '@/features/tasks/api';
import { useQuery } from '@tanstack/react-query';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Morning ritual';
  if (h < 17) return 'Afternoon checkpoint';
  return 'Evening closeout';
}

const TIERS = ['Quick wins', 'Steady', 'Hard', 'Boss'] as const;

function tierName(difficulty: number) {
  if (difficulty <= 2) return TIERS[0];
  if (difficulty === 3) return TIERS[1];
  if (difficulty === 4) return TIERS[2];
  return TIERS[3];
}

const QUICK_ACTIONS = [
  { label: 'Focus',  icon: 'timer-outline',   route: 'FocusMode', accent: '#7C5CFF' },
  { label: 'Search', icon: 'search-outline',  route: 'Search',    accent: '#52B6FF' },
] as const;

export function TodayScreen() {
  const nav = useNavigation<any>();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const { data, isLoading, refetch } = useDashboard();
  const { mutate: complete, isPending, variables } = useCompleteTask();
  const skipTaskForToday = useSessionUIStore((s) => s.skipTaskForToday);
  const isSkippedToday = useSessionUIStore((s) => s.isSkippedToday);

  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [morningWalkPrompt, setMorningWalkPrompt] = useState(false);

  const { data: meData } = useQuery({
    queryKey: ['me'],
    queryFn: async () => (await authApi.me()).data,
    staleTime: 1000 * 60 * 10,
  });

  const userGoals: string[] = meData?.goals ?? [];
  const goalBundles = getBundlesForGoals(userGoals);

  const streak       = data?.streak ?? 0;
  const level        = data?.level ?? 1;
  const xpInLevel    = (data?.xp ?? 0) % 100;
  const xpToNext     = 100;
  const completedToday = data?.total_completions ?? 0;
  const consistency  = Math.round(data?.consistency_index ?? 0);

  const rawTasks = data?.tasks ?? [];
  const tasks = useMemo(() => rawTasks.filter((t) => !isSkippedToday(t.id)), [rawTasks, isSkippedToday]);

  const hasStepsTasks = useMemo(() => tasks.some((t) => t.sensor_type === 'steps'), [tasks]);
  const { steps: liveSteps } = useMotionTracker(hasStepsTasks);

  const stepTasks = useMemo(() => tasks.filter((t) => t.sensor_type === 'steps'), [tasks]);
  const streakProtectTask = stepTasks.find((task) => liveSteps >= (task.sensor_config?.streakProtectThreshold ?? 8000));
  const shouldShowStreakProtect = !!streakProtectTask && streak > 0 && completedToday === 0 && new Date().getHours() >= 17;

  const denom = Math.max(1, completedToday + tasks.length);
  const dayProgress = tasks.length === 0 && rawTasks.length === 0
    ? (completedToday > 0 ? 1 : 0)
    : Math.min(1, completedToday / denom);

  const nextTask = tasks[0];
  const comebackBundle = getRoutineBundle('comeback-reset');
  const shouldShowRecovery = completedToday === 0 && (consistency < 60 || tasks.length >= 3 || streak > 0);

  const sections = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const t of tasks) {
      const k = tierName(t.difficulty);
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(t);
    }
    return Array.from(map.entries()).map(([title, data]) => ({ title, data }));
  }, [tasks]);

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const handleComplete = (taskId: number) => {
    const task = tasks.find((t) => t.id === taskId);
    const xp = (task?.difficulty ?? 1) * 10;
    complete(
      { taskId },
      {
        onSuccess: (res) => {
          if (task?.sensor_type === 'steps' && new Date().getHours() < (task.sensor_config?.earlyWindowHour ?? 10)) {
            setMorningWalkPrompt(true);
          }
          setToast({ message: `+${res?.xp_gained || xp} XP earned!`, type: 'success' });
        },
        onError: () => setToast({ message: 'Failed to complete task', type: 'error' }),
      }
    );
  };

  const handleSkip = (taskId: number) => {
    skipTaskForToday(taskId);
    setToast({ message: 'Task skipped for today', type: 'info' });
  };

  if (isLoading && !data) {
    return (
      <View style={[s.container, { backgroundColor: colors.bg0 }]}>
        <View style={s.loading}>
          <Text style={{ color: colors.text, fontSize: 16 }}>Loading your missions...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[s.container, { backgroundColor: colors.bg0 }]}>
      {toast && <SimpleToast message={toast.message} type={toast.type} onDismiss={() => setToast(null)} />}

      <SectionList
        sections={sections}
        keyExtractor={(item) => String(item.id)}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={[s.list, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListHeaderComponent={
          <View style={{ paddingTop: insets.top + spacing[3], gap: spacing[4] }}>

            {/* ── Header ── */}
            <View style={s.headerRow}>
              <View style={{ flex: 1 }}>
                <CText variant="micro" tone="muted" style={{ letterSpacing: 1.2, textTransform: 'uppercase' }}>{greeting()}</CText>
                <CText variant="heroTitle" style={{ marginTop: 2 }}>
                  {user?.name ? user.name : 'Champion'}
                </CText>
              </View>
              <TouchableOpacity
                style={[s.searchBtn, { backgroundColor: colors.bg1, borderColor: colors.strokeSubtle }]}
                onPress={() => nav.navigate('Search')}
              >
                <Ionicons name="search" size={18} color={colors.textSub} />
              </TouchableOpacity>
            </View>

            {/* ── Hero card ── */}
            <Surface layer="bg1" rounded="xl" border style={s.hero}>
              <LinearGradient colors={[colors.primaryWash, 'transparent']} style={StyleSheet.absoluteFill} />
              <View style={s.heroTop}>
                <View style={{ gap: spacing[1] }}>
                  <CText variant="sectionLabel" tone="primary">Streak</CText>
                  <CText variant="heroNumber">{streak}</CText>
                  <CText variant="caption" tone="sub">{completedToday} done today</CText>
                </View>
                <View style={{ position: 'relative', alignItems: 'center', justifyContent: 'center' }}>
                  <StaticProgressRing size={110} strokeWidth={10} progress={dayProgress} />
                  <View style={s.ringCenter}>
                    <CText variant="micro" tone="muted">Today</CText>
                    <CText variant="title">{Math.round(dayProgress * 100)}%</CText>
                  </View>
                </View>
              </View>
              <View style={{ marginTop: spacing[4] }}>
                <StaticXPBar level={level} xpInLevel={xpInLevel} xpToNext={xpToNext} />
              </View>
            </Surface>

            {/* ── Horizontal stat cards ── */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.statScroll}>
              {([
                { label: 'Steps',       value: liveSteps.toLocaleString(), icon: 'footsteps-outline',   color: colors.success },
                { label: 'Tasks open',  value: String(tasks.length),       icon: 'list-outline',         color: colors.primary },
                { label: 'XP',          value: String((data?.xp ?? 0)),    icon: 'flash-outline',        color: colors.warning },
                { label: 'Coins',       value: String((data?.coins ?? 0)), icon: 'logo-bitcoin',         color: colors.yellow  },
                { label: 'CI',          value: `${consistency}%`,          icon: 'pulse-outline',        color: colors.primary2 },
              ] as const).map((card, i) => (
                <Surface key={i} layer="bg1" rounded="lg" border style={[s.statCard, { borderColor: card.color + '33' }]}>
                  <LinearGradient colors={[card.color + '18', 'transparent']} style={StyleSheet.absoluteFill} />
                  <View style={[s.statIconWrap, { backgroundColor: card.color + '22' }]}>
                    <Ionicons name={card.icon as any} size={18} color={card.color} />
                  </View>
                  <CText variant="title" style={{ color: card.color, marginTop: spacing[2] }}>{card.value}</CText>
                  <CText variant="micro" tone="muted">{card.label}</CText>
                </Surface>
              ))}
            </ScrollView>

            {/* ── Quick Actions ── */}
            <View style={s.quickActions}>
              {QUICK_ACTIONS.map((a) => (
                <TouchableOpacity
                  key={a.label}
                  style={[s.actionBtn, { backgroundColor: colors.bg1, borderColor: colors.strokeSubtle }]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                    nav.navigate(a.route);
                  }}
                >
                  <View style={[s.actionIconWrap, { backgroundColor: a.accent + '18' }]}>
                    <Ionicons name={a.icon as any} size={20} color={a.accent} />
                  </View>
                  <CText variant="micro" style={{ color: colors.textSub, marginTop: spacing[1] }}>{a.label}</CText>
                </TouchableOpacity>
              ))}
            </View>

            {/* ── Quick Capture ── */}
            <Surface layer="bg1" rounded="xl" border style={s.captureCard}>
              <View style={s.captureHeader}>
                <View style={{ flex: 1 }}>
                  <CText variant="sectionLabel" tone="muted">Quick capture</CText>
                </View>
                <TouchableOpacity
                  style={[s.captureBtn, { backgroundColor: colors.primaryWash }]}
                  onPress={() => nav.navigate('Create')}
                >
                  <CText variant="micro" tone="primary">Open builder</CText>
                </TouchableOpacity>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: spacing[2], paddingTop: spacing[2], paddingRight: spacing[4] }}
              >
                {goalBundles.map((bundle) => (
                  <TouchableOpacity
                    key={bundle.id}
                    style={[s.captureChip, { backgroundColor: colors.bg2, borderColor: bundle.accent + '55' }]}
                    onPress={() => nav.navigate('Create', { bundleId: bundle.id })}
                  >
                    <Ionicons name={bundle.icon as any} size={15} color={bundle.accent} />
                    <View>
                      <CText variant="micro" tone="sub">{bundle.label}</CText>
                      <CText variant="micro" tone="muted">{bundle.tasks.length} tasks</CText>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </Surface>

            {/* ── Momentum Pulse ── */}
            <Surface layer="bg1" rounded="xl" border style={s.pulseCard}>
              <View style={s.pulseHeader}>
                <View style={{ flex: 1 }}>
                  <CText variant="sectionLabel" tone="muted">Momentum</CText>
                </View>
                <View style={[s.pulseBadge, {
                  backgroundColor:
                    consistency >= 70 ? colors.successDim :
                    consistency >= 40 ? colors.warningDim :
                    colors.errorDim,
                  borderWidth: 1,
                  borderColor:
                    consistency >= 70 ? colors.success + '44' :
                    consistency >= 40 ? colors.warning + '44' :
                    colors.error + '44',
                }]}>
                  <Ionicons
                    name={
                      consistency >= 70 ? 'trending-up' :
                      consistency >= 40 ? 'remove' :
                      'trending-down'
                    }
                    size={12}
                    color={
                      consistency >= 70 ? colors.success :
                      consistency >= 40 ? colors.warning :
                      colors.error
                    }
                  />
                  <CText
                    variant="micro"
                    style={{
                      color:
                        consistency >= 70 ? colors.success :
                        consistency >= 40 ? colors.warning :
                        colors.error,
                      fontWeight: '800',
                    }}
                  >
                    {consistency}%
                  </CText>
                </View>
              </View>
              <View style={s.pulseStats}>
                <View style={[s.pulseTile, { backgroundColor: colors.bg2, borderColor: colors.strokeSubtle }]}>
                  <CText variant="micro" tone="muted">Open</CText>
                  <CText variant="title" style={s.tileNumber}>{tasks.length}</CText>
                </View>
                <View style={[s.pulseTile, { backgroundColor: colors.bg2, borderColor: colors.strokeSubtle }]}>
                  <CText variant="micro" tone="muted">Done today</CText>
                  <CText variant="title" style={s.tileNumber}>{completedToday}</CText>
                </View>
                <View style={[s.pulseTile, { backgroundColor: colors.bg2, borderColor: colors.strokeSubtle }]}>
                  <CText variant="micro" tone="muted">Level</CText>
                  <CText variant="title" style={s.tileNumber}>{level}</CText>
                </View>
              </View>
              {nextTask ? (
                <TouchableOpacity
                  style={[s.nextUpCard, { backgroundColor: colors.primaryWash }]}
                  onPress={() => nav.navigate('FocusMode')}
                >
                  <View style={s.nextUpText}>
                    <CText variant="micro" tone="primary">Next up</CText>
                    <CText variant="body" numberOfLines={1} style={{ marginTop: spacing[1] }}>{nextTask.title}</CText>
                    <CText variant="micro" tone="sub" style={{ marginTop: spacing[1] }}>
                      {nextTask.estimated_minutes ?? 15} min focus sprint
                    </CText>
                  </View>
                  <Ionicons name="arrow-forward-circle-outline" size={24} color={colors.primary} />
                </TouchableOpacity>
              ) : null}
            </Surface>

            {/* ── Comeback mode ── */}
            {shouldShowRecovery && comebackBundle ? (
              <Surface layer="bg1" rounded="xl" border style={s.promptCard}>
                <View style={s.promptHeader}>
                  <Ionicons name="refresh-outline" size={18} color={colors.error} />
                  <CText variant="sectionLabel" tone="muted">Comeback</CText>
                </View>
                <TouchableOpacity
                  style={[s.promptAction, { backgroundColor: colors.error + '18' }]}
                  onPress={() => nav.navigate('Create', { bundleId: comebackBundle.id })}
                >
                  <Ionicons name="rocket-outline" size={16} color={colors.error} />
                  <CText variant="caption" style={{ color: colors.error }}>Launch comeback reset</CText>
                </TouchableOpacity>
              </Surface>
            ) : null}

            {/* ── AI Coaching (top 2 insights, priority-sorted) ── */}
            {data?.insights && data.insights.length > 0 && (
              <Surface layer="bg1" rounded="xl" border style={s.insightCard}>
                <View style={s.insightHeader}>
                  <Ionicons name="bulb" size={20} color={colors.yellow} />
                  <CText variant="sectionLabel" tone="muted">AI Coaching</CText>
                </View>
                <View style={{ marginTop: spacing[3], gap: spacing[3] }}>
                  {data.insights.slice(0, 2).map((insight, i) => (
                    <View
                      key={i}
                      style={[s.insightRow, { backgroundColor: colors.bg2, borderColor: colors.strokeSubtle }]}
                    >
                      <Ionicons
                        name={insight.priority === 1 ? 'alert-circle-outline' : 'sparkles-outline'}
                        size={16}
                        color={insight.priority === 1 ? colors.warning : colors.primary}
                      />
                      <CText variant="caption" style={{ flex: 1 }}>{insight.message}</CText>
                    </View>
                  ))}
                </View>
              </Surface>
            )}

            {/* ── Streak protection ── */}
            {shouldShowStreakProtect && streakProtectTask && (
              <Surface layer="bg1" rounded="xl" border style={s.promptCard}>
                <View style={s.promptHeader}>
                  <Ionicons name="shield-checkmark-outline" size={18} color={colors.warning} />
                  <CText variant="sectionLabel" tone="muted">Streak protection</CText>
                </View>
                <CText variant="body" style={{ marginTop: spacing[2] }}>
                  You've already walked {liveSteps.toLocaleString()} steps. Your walk counts — mark it done?
                </CText>
                <TouchableOpacity
                  style={[s.promptAction, { backgroundColor: colors.warning + '22' }]}
                  onPress={() => handleComplete(streakProtectTask.id)}
                >
                  <Ionicons name="checkmark-circle-outline" size={16} color={colors.warning} />
                  <CText variant="caption" style={{ color: colors.warning }}>Use walk for today's streak</CText>
                </TouchableOpacity>
              </Surface>
            )}

            {/* ── Morning walk prompt ── */}
            {morningWalkPrompt && (
              <Surface layer="bg1" rounded="xl" border style={s.promptCard}>
                <View style={s.promptHeader}>
                  <Ionicons name="sunny-outline" size={18} color={colors.primary} />
                  <CText variant="sectionLabel" tone="muted">Auto-suggestion</CText>
                </View>
                <CText variant="body" style={{ marginTop: spacing[2] }}>
                  Early win. Want to lock in a repeatable morning walk template?
                </CText>
                <View style={s.promptActionsRow}>
                  <TouchableOpacity
                    style={[s.promptAction, { backgroundColor: colors.primaryWash }]}
                    onPress={() => {
                      setMorningWalkPrompt(false);
                      nav.navigate('Create', {
                        template: {
                          title: 'Morning walk reset',
                          description: 'A quick outdoor walk before the day gets noisy.',
                          difficulty: 2,
                          estimated_minutes: 25,
                          schedule_type: 'daily',
                          sensor_type: 'steps',
                          target: 4000,
                        },
                      });
                    }}
                  >
                    <Ionicons name="add-circle-outline" size={16} color={colors.primary} />
                    <CText variant="caption" tone="primary" numberOfLines={1}>Add morning walk</CText>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[s.promptAction, { backgroundColor: colors.bg2 }]}
                    onPress={() => setMorningWalkPrompt(false)}
                  >
                    <Ionicons name="close-outline" size={16} color={colors.textSub} />
                    <CText variant="caption" tone="sub" numberOfLines={1}>Dismiss</CText>
                  </TouchableOpacity>
                </View>
              </Surface>
            )}

            {/* ── Section header ── */}
            <CText variant="sectionLabel" tone="muted">Today's missions</CText>
          </View>
        }
        renderSectionHeader={({ section }) => (
          <View style={{ marginTop: spacing[4], marginBottom: spacing[2] }}>
            <CText variant="sectionLabel" tone="muted">{section.title}</CText>
          </View>
        )}
        renderItem={({ item }) => (
          <TaskCard
            task={item}
            disabled={isPending && variables?.taskId === item.id}
            onComplete={handleComplete}
            onSkip={handleSkip}
            liveSteps={liveSteps}
          />
        )}
        ListEmptyComponent={
          <Surface layer="bg1" rounded="xl" border style={[s.empty, { marginTop: spacing[6] }]}>
            <LinearGradient colors={['rgba(124,92,255,0.18)', 'transparent']} style={StyleSheet.absoluteFill} />
            <Ionicons name="sparkles" size={32} color={colors.primary2} />
            <CText variant="title">All clear.</CText>
            <CText variant="caption" tone="sub" style={{ textAlign: 'center' }}>
              Add one tiny mission — momentum loves a first rep.
            </CText>
            <TouchableOpacity
              style={[s.emptyBtn, { backgroundColor: colors.primary }]}
              onPress={() => nav.navigate('Create')}
            >
              <Ionicons name="add" size={20} color="#fff" />
              <Text style={s.emptyBtnText}>Create Task</Text>
            </TouchableOpacity>
          </Surface>
        }
      />
    </View>
  );
}

const s = StyleSheet.create({
  container:        { flex: 1 },
  loading:          { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list:             { paddingHorizontal: spacing[5] },

  // Header
  headerRow:        { flexDirection: 'row', alignItems: 'flex-start', gap: spacing[3] },
  searchBtn:        { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, borderWidth: 1, flexShrink: 0 },

  // Stats card
  hero:             { padding: spacing[5], overflow: 'hidden' },
  // flexWrap so ring never overlaps streak number on tiny screens
  heroTop:          { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing[4], flexWrap: 'wrap' },
  ringCenter:       { position: 'absolute', alignItems: 'center', justifyContent: 'center' },

  // Horizontal stat cards
  statScroll:       { gap: spacing[3], paddingRight: spacing[5] },
  statCard:         { width: 100, padding: spacing[3], alignItems: 'center', overflow: 'hidden', borderWidth: 1 },
  statIconWrap:     { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },

  // Quick actions
  quickActions:     { flexDirection: 'row', gap: spacing[2] },
  actionBtn:        { flex: 1, flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: spacing[1], paddingVertical: spacing[4], paddingHorizontal: spacing[1], borderRadius: 12, borderWidth: 1 },
  actionIconWrap:   { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },

  // Quick capture
  // overflow:'hidden' on the card clips the gradient; the ScrollView handles its own overflow
  captureCard:      { padding: spacing[4], overflow: 'hidden' },
  // alignItems:'center' keeps button vertically centred with the title block
  captureHeader:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing[3] },
  // pill-shaped button so it never bleeds outside the card
  captureBtn:       { paddingHorizontal: spacing[3], paddingVertical: spacing[1] + 2, borderRadius: radius.pill, flexShrink: 0 },
  captureChip:      { borderWidth: 1, borderRadius: radius.lg, paddingHorizontal: spacing[3], paddingVertical: spacing[3], flexDirection: 'row', alignItems: 'center', gap: spacing[2] },

  // Momentum pulse
  pulseCard:        { padding: spacing[4], gap: spacing[3], overflow: 'hidden' },
  // alignItems:'center' keeps badge vertically centred; flex:1 on title prevents badge overflow
  pulseHeader:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing[3] },
  pulseBadge:       { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, flexShrink: 0 },
  pulseStats:       { flexDirection: 'row', gap: spacing[2] },
  // minHeight so all 3 tiles are the same height regardless of number size
  pulseTile:        { flex: 1, borderWidth: 1, borderRadius: radius.md, padding: spacing[3], minHeight: 72, justifyContent: 'space-between' },
  tileNumber:       { marginTop: spacing[1] },
  // overflow:'hidden' + minWidth:0 prevents long task title from pushing the arrow icon out
  nextUpCard:       { borderRadius: radius.lg, padding: spacing[3], flexDirection: 'row', alignItems: 'center', gap: spacing[3], overflow: 'hidden' },
  nextUpText:       { flex: 1, minWidth: 0 },

  // Prompts
  promptCard:       { padding: spacing[4], overflow: 'hidden' },
  promptHeader:     { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  // maxWidth:'100%' prevents action button from overflowing on narrow screens
  promptAction:     { flexDirection: 'row', alignItems: 'center', gap: spacing[2], paddingVertical: spacing[2], paddingHorizontal: spacing[3], borderRadius: radius.md, marginTop: spacing[3], alignSelf: 'flex-start', maxWidth: '100%' },
  promptActionsRow: { flexDirection: 'row', gap: spacing[2], flexWrap: 'wrap', marginTop: spacing[1] },

  // AI Coaching
  insightCard:      { padding: spacing[4], overflow: 'hidden' },
  insightHeader:    { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  // alignItems:'center' aligns icon with first line of text cleanly
  insightRow:       { flexDirection: 'row', alignItems: 'center', gap: spacing[2], borderWidth: 1, borderRadius: radius.md, padding: spacing[3] },

  // Empty state
  empty:            { padding: spacing[6], alignItems: 'center', gap: spacing[3], overflow: 'hidden' },
  emptyBtn:         { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 999, marginTop: spacing[2] },
  emptyBtnText:     { color: '#fff', fontSize: 15, fontWeight: '700' },
});
