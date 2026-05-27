import { useMemo, useRef } from 'react';
import { ScrollView, StyleSheet, View, Text, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDashboard, useWeeklyReport, useWeeklyTrend } from '@/features/tasks/hooks/useTasks';
import { useTheme } from '@/store/ThemeContext';
import { spacing, radius } from '@/constants/theme';
import { CText } from '@/components/primitives/CText';
import { Surface } from '@/components/primitives/Surface';

const { width: SW } = Dimensions.get('window');
const H_PAD       = spacing[5];
const CARD_W      = SW - H_PAD * 2 - spacing[5] * 2; // inner width of card
const CELL_GAP    = 3;
const CELL_SIZE   = Math.floor((CARD_W - 20 - 6 * CELL_GAP) / 7); // 20 = day-label col
const DAY_LABEL_W = 20;
const MONTHS_BACK = 5;
const DAY_LABELS  = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

// ── Helpers ───────────────────────────────────────────────────────────────────
function buildHeatmapData(trendWeeks: any[]): Map<string, number> {
  const map = new Map<string, number>();
  trendWeeks.forEach((w) => {
    const start  = new Date(w.week_start);
    const perDay = Math.max(1, Math.round(w.completions / 7));
    for (let d = 0; d < 7; d++) {
      const day = new Date(start);
      day.setDate(start.getDate() + d);
      if (w.completions > 0) map.set(day.toISOString().split('T')[0], perDay);
    }
  });
  return map;
}

function cellColor(count: number, primary: string, bg2: string): string {
  if (count <= 0) return bg2;
  if (count === 1) return primary + '40';
  if (count === 2) return primary + '70';
  if (count === 3) return primary + 'A0';
  return primary;
}

// Returns array of 7 items per row, null = padding
function buildMonthGrid(year: number, month: number): (number | null)[][] {
  const firstDow    = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const rows: (number | null)[][] = [];
  let day = 1 - firstDow;
  for (let r = 0; r < 6; r++) {
    const row: (number | null)[] = [];
    for (let c = 0; c < 7; c++) {
      row.push(day >= 1 && day <= daysInMonth ? day : null);
      day++;
    }
    if (row.every(d => d === null)) break;
    rows.push(row);
  }
  return rows;
}

function nextMilestone(level: number, streak: number, totalXP: number) {
  if (streak < 7)  return { title: '7-day streak', detail: `${7 - streak} days left`, icon: 'flame-outline' as const, progress: streak / 7 };
  if (level < 5)   return { title: 'Level 5', detail: `${Math.max(0, 500 - totalXP)} XP left`, icon: 'trophy-outline' as const, progress: Math.min(1, totalXP / 500) };
  if (streak < 30) return { title: '30-day streak', detail: `${30 - streak} days left`, icon: 'shield-checkmark-outline' as const, progress: streak / 30 };
  return { title: 'System locked in', detail: 'Keep stacking clean days', icon: 'shield-checkmark-outline' as const, progress: 1 };
}

export function ProgressScreen() {
  const { colors } = useTheme();
  const insets     = useSafeAreaInsets();
  const calRef     = useRef<ScrollView>(null);

  const { data, isLoading }    = useDashboard();
  const { data: weeklyReport } = useWeeklyReport();
  const { data: weeklyTrend }  = useWeeklyTrend(MONTHS_BACK * 5);

  const streak           = data?.streak ?? 0;
  const level            = data?.level ?? 1;
  const totalXP          = data?.xp ?? 0;
  const longestStreak    = data?.longest_streak ?? 0;
  const totalCompletions = data?.total_completions ?? 0;
  const consistency      = Math.round(data?.consistency_index ?? 0);
  const milestone        = nextMilestone(level, streak, totalXP);
  const trendWeeks       = weeklyTrend?.weeks ?? [];
  const maxCompletions   = Math.max(...trendWeeks.map((w: any) => w.completions), 1);
  const tasks            = data?.tasks ?? [];

  const heatmapData = useMemo(() => buildHeatmapData(trendWeeks), [trendWeeks]);

  const months = useMemo(() => {
    const today = new Date();
    return Array.from({ length: MONTHS_BACK + 1 }, (_, i) => {
      const d = new Date(today.getFullYear(), today.getMonth() - (MONTHS_BACK - i), 1);
      return {
        year:  d.getFullYear(),
        month: d.getMonth(),
        label: d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        short: d.toLocaleDateString('en-US', { month: 'short' }),
      };
    });
  }, []);

  const todayStr = new Date().toISOString().split('T')[0];

  if (isLoading) {
    return (
      <View style={[s.container, { backgroundColor: colors.bg0 }]}>
        <View style={s.loading}><Text style={{ color: colors.text }}>Loading...</Text></View>
      </View>
    );
  }

  return (
    <View style={[s.container, { backgroundColor: colors.bg0 }]}>
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingTop: insets.top + spacing[4], paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header ── */}
        <View style={s.header}>
          <CText variant="heroTitle">Progress</CText>
          <CText variant="caption" tone="sub">Your consistency over time</CText>
        </View>

        {/* ── Summary strip ── */}
        <View style={s.summaryRow}>
          {([
            { label: 'Streak',  value: streak,           icon: 'flame',            color: colors.warning },
            { label: 'Longest', value: longestStreak,    icon: 'trophy',           color: colors.yellow  },
            { label: 'Done',    value: totalCompletions, icon: 'checkmark-circle', color: colors.success },
            { label: 'Level',   value: level,            icon: 'star',             color: colors.primary },
          ] as const).map((item, i) => (
            <Surface key={i} layer="bg1" rounded="lg" border style={s.summaryTile}>
              <Ionicons name={item.icon as any} size={16} color={item.color} />
              <CText variant="title" style={{ marginTop: spacing[1], color: item.color }}>{item.value}</CText>
              <CText variant="micro" tone="muted">{item.label}</CText>
            </Surface>
          ))}
        </View>

        {/* ── Activity Calendar ── */}
        <Surface layer="bg1" rounded="xl" border style={s.card}>
          <View style={s.cardHeader}>
            <View style={[s.iconBox, { backgroundColor: colors.primaryDim }]}>
              <Ionicons name="calendar-outline" size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <CText variant="sectionLabel" tone="primary">Activity</CText>
              <CText variant="caption" tone="sub">Swipe to browse months</CText>
            </View>
          </View>

          {/* Month pager */}
          <ScrollView
            ref={calRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onContentSizeChange={() => calRef.current?.scrollToEnd({ animated: false })}
          >
            {months.map(({ year, month, label }) => {
              const rows = buildMonthGrid(year, month);
              return (
                <View key={label} style={[s.monthPanel, { width: CARD_W }]}>
                  {/* Month name */}
                  <CText variant="body" style={{ fontWeight: '800', textAlign: 'center', marginBottom: spacing[3], color: colors.text }}>
                    {label}
                  </CText>

                  {/* Grid: day-label col on left + 7-col day grid */}
                  <View style={s.calGrid}>
                    {/* Left: S M T W T F S labels */}
                    <View style={s.dayLabelCol}>
                      {DAY_LABELS.map((d, i) => (
                        <View key={i} style={[s.dayLabelCell, { height: CELL_SIZE }]}>
                          <CText variant="micro" tone="muted" style={s.dayLabelText}>{d}</CText>
                        </View>
                      ))}
                    </View>

                    {/* Right: week rows */}
                    <View style={{ flex: 1 }}>
                      {rows.map((row, ri) => (
                        <View key={ri} style={[s.weekRow, { marginBottom: CELL_GAP }]}>
                          {row.map((day, ci) => {
                            if (day === null) {
                              return <View key={ci} style={[s.calCell, { width: CELL_SIZE, height: CELL_SIZE }]} />;
                            }
                            const dateStr  = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                            const count    = heatmapData.get(dateStr) ?? 0;
                            const isToday  = dateStr === todayStr;
                            const isFuture = dateStr > todayStr;
                            return (
                              <View
                                key={ci}
                                style={[
                                  s.calCell,
                                  {
                                    width: CELL_SIZE,
                                    height: CELL_SIZE,
                                    backgroundColor: isFuture ? 'transparent' : cellColor(count, colors.primary, colors.bg2),
                                    borderWidth: isToday ? 2 : 0,
                                    borderColor: colors.primary,
                                  },
                                ]}
                              />
                            );
                          })}
                        </View>
                      ))}
                    </View>
                  </View>
                </View>
              );
            })}
          </ScrollView>

          {/* Legend */}
          <View style={s.legend}>
            <CText variant="micro" tone="muted">None</CText>
            {[0, 1, 2, 3, 4].map((v) => (
              <View key={v} style={[s.legendCell, { backgroundColor: cellColor(v, colors.primary, colors.bg2) }]} />
            ))}
            <CText variant="micro" tone="muted">Full</CText>
          </View>
        </Surface>

        {/* ── Active Tasks Progress ── */}
        {tasks.length > 0 && (
          <Surface layer="bg1" rounded="xl" border style={s.card}>
            <View style={s.cardHeader}>
              <View style={[s.iconBox, { backgroundColor: colors.successDim }]}>
                <Ionicons name="checkmark-done-outline" size={20} color={colors.success} />
              </View>
              <View style={{ flex: 1 }}>
                <CText variant="sectionLabel" tone="muted">Active Tasks</CText>
                <CText variant="caption" tone="sub">{tasks.length} tasks · today's status</CText>
              </View>
            </View>
            <View style={{ gap: spacing[3] }}>
              {tasks.slice(0, 6).map((task: any) => {
                const diffColor =
                  task.difficulty <= 2 ? colors.success :
                  task.difficulty === 3 ? colors.warning :
                  colors.error;
                return (
                  <View key={task.id} style={s.taskRow}>
                    <View style={[s.taskDot, { backgroundColor: diffColor }]} />
                    <CText variant="caption" style={{ flex: 1 }} numberOfLines={1}>{task.title}</CText>
                    <View style={[s.diffBadge, { backgroundColor: diffColor + '22' }]}>
                      <CText variant="micro" style={{ color: diffColor, fontWeight: '800' }}>D{task.difficulty}</CText>
                    </View>
                  </View>
                );
              })}
              {tasks.length > 6 && (
                <CText variant="micro" tone="muted">+{tasks.length - 6} more tasks</CText>
              )}
            </View>
          </Surface>
        )}

        {/* ── Weekly bar chart ── */}
        {trendWeeks.length > 0 && (
          <Surface layer="bg1" rounded="xl" border style={s.card}>
            <View style={s.cardHeader}>
              <View style={[s.iconBox, { backgroundColor: colors.successDim }]}>
                <Ionicons name="analytics-outline" size={20} color={colors.success} />
              </View>
              <View style={{ flex: 1 }}>
                <CText variant="sectionLabel" tone="muted">Weekly</CText>
                <CText variant="caption" tone="sub">Last {trendWeeks.length} weeks</CText>
              </View>
              {weeklyTrend?.week_over_week?.completions_delta != null && (
                <View style={[s.deltaBadge, {
                  backgroundColor: weeklyTrend.week_over_week.completions_delta >= 0 ? colors.successDim : colors.errorDim,
                }]}>
                  <Ionicons
                    name={weeklyTrend.week_over_week.completions_delta >= 0 ? 'trending-up' : 'trending-down'}
                    size={12}
                    color={weeklyTrend.week_over_week.completions_delta >= 0 ? colors.success : colors.error}
                  />
                  <CText variant="micro" style={{
                    color: weeklyTrend.week_over_week.completions_delta >= 0 ? colors.success : colors.error,
                    fontWeight: '800',
                  }}>
                    {weeklyTrend.week_over_week.completions_delta > 0 ? '+' : ''}
                    {weeklyTrend.week_over_week.completions_delta}
                  </CText>
                </View>
              )}
            </View>
            <View style={s.barChart}>
              {trendWeeks.map((week: any) => {
                const pct = Math.max(6, (week.completions / maxCompletions) * 100);
                return (
                  <View key={week.week_start} style={s.barCol}>
                    <View style={[s.barTrack, { backgroundColor: colors.bg2 }]}>
                      <LinearGradient
                        colors={[colors.primary, colors.primary + '66']}
                        style={[s.barFill, { height: `${pct}%` }]}
                      />
                    </View>
                    <CText variant="micro" tone="muted" style={s.barLabel}>
                      {new Date(week.week_start).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </CText>
                  </View>
                );
              })}
            </View>
          </Surface>
        )}

        {/* ── Consistency score ── */}
        <Surface layer="bg1" rounded="xl" border style={s.card}>
          <View style={s.cardHeader}>
            <View style={[s.iconBox, { backgroundColor: colors.primaryDim }]}>
              <Ionicons name="pulse-outline" size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <CText variant="sectionLabel" tone="muted">Consistency</CText>
              <CText variant="caption" tone="sub">Last week recap</CText>
            </View>
          </View>
          <View style={s.reviewRow}>
            {([
              { label: 'Done',  value: weeklyReport?.completions ?? 0,                   color: colors.primary },
              { label: 'XP',    value: weeklyReport?.xp_earned ?? 0,                     color: colors.yellow  },
              { label: 'Score', value: Math.round(weeklyReport?.consistency_index ?? consistency), color: colors.success },
            ]).map((tile, i) => (
              <View key={i} style={[s.reviewTile, { backgroundColor: colors.bg2, borderColor: colors.strokeSubtle }]}>
                <CText variant="micro" tone="muted">{tile.label}</CText>
                <CText variant="title" style={{ marginTop: spacing[1], color: tile.color }}>{tile.value}</CText>
              </View>
            ))}
          </View>
          {weeklyReport?.improvement_tip ? (
            <View style={[s.insightRow, { backgroundColor: colors.bg2, borderColor: colors.strokeSubtle, marginTop: spacing[3] }]}>
              <Ionicons name="arrow-up-circle-outline" size={16} color={colors.success} />
              <CText variant="caption" style={{ flex: 1 }}>{weeklyReport.improvement_tip}</CText>
            </View>
          ) : null}
        </Surface>

        {/* ── Next milestone ── */}
        <Surface layer="bg1" rounded="xl" border style={s.cardClip}>
          <LinearGradient colors={[colors.primaryWash, 'transparent']} style={StyleSheet.absoluteFill} />
          <View style={s.cardHeader}>
            <View style={[s.iconBox, { backgroundColor: colors.primaryDim }]}>
              <Ionicons name={milestone.icon} size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <CText variant="sectionLabel" tone="primary">Next unlock</CText>
              <CText variant="caption" tone="sub">{milestone.detail}</CText>
            </View>
          </View>
          <CText variant="body" style={{ fontWeight: '700' }}>{milestone.title}</CText>
          <View style={{ marginTop: spacing[3] }}>
            <View style={[s.milestoneTrack, { backgroundColor: colors.bg2 }]}>
              <LinearGradient
                colors={[colors.primary, colors.primary2]}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={[s.milestoneFill, { width: `${Math.round(milestone.progress * 100)}%` }]}
              />
            </View>
            <CText variant="micro" tone="muted" style={{ marginTop: spacing[1] }}>
              {Math.round(milestone.progress * 100)}%
            </CText>
          </View>
        </Surface>

      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  loading:   { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll:    { paddingHorizontal: H_PAD, gap: spacing[4] },
  header:    { gap: spacing[1] },

  summaryRow:  { flexDirection: 'row', gap: spacing[2] },
  summaryTile: { flex: 1, padding: spacing[3], alignItems: 'center', gap: 2 },

  card:       { padding: spacing[5] },
  cardClip:   { padding: spacing[5], overflow: 'hidden' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing[3], marginBottom: spacing[3] },
  iconBox:    { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },

  // Calendar
  monthPanel:   { paddingBottom: spacing[2] },
  calGrid:      { flexDirection: 'row', gap: CELL_GAP },
  dayLabelCol:  { width: DAY_LABEL_W, gap: CELL_GAP },
  dayLabelCell: { justifyContent: 'center', alignItems: 'center' },
  dayLabelText: { fontSize: 9, fontWeight: '800' },
  weekRow:      { flexDirection: 'row', gap: CELL_GAP },
  calCell:      { borderRadius: 3 },

  legend:     { flexDirection: 'row', alignItems: 'center', gap: spacing[1], marginTop: spacing[3], justifyContent: 'flex-end' },
  legendCell: { width: 12, height: 12, borderRadius: 2 },

  // Active tasks
  taskRow:   { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  taskDot:   { width: 8, height: 8, borderRadius: 4 },
  diffBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },

  // Bar chart
  barChart: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing[2], height: 100 },
  barCol:   { flex: 1, alignItems: 'center', gap: 2 },
  barTrack: { width: '100%', flex: 1, borderRadius: radius.sm, overflow: 'hidden', justifyContent: 'flex-end' },
  barFill:  { width: '100%', borderRadius: radius.sm, minHeight: 6 },
  barLabel: { fontSize: 9, textAlign: 'center' },
  deltaBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },

  // Review
  reviewRow:  { flexDirection: 'row', gap: spacing[2] },
  reviewTile: { flex: 1, borderWidth: 1, borderRadius: radius.lg, padding: spacing[3] },
  insightRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2], borderWidth: 1, borderRadius: radius.md, padding: spacing[3] },

  // Milestone
  milestoneTrack: { height: 8, borderRadius: 4, overflow: 'hidden' },
  milestoneFill:  { height: '100%', borderRadius: 4 },
});
