import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../store/ThemeContext';
import Card from '../Card';
import { font, spacing, radius, gradients, shadow } from '../../constants/theme';

type CalendarDay = {
  date: Date;
  completed: number;
  total: number;
  intensity: number;
};

type ActivityItem = {
  text: string;
  time: string;
};

type DashboardData = {
  performance_windows?: {
    best_hour: number;
    avg_completions: number;
  };
  recent_activity?: ActivityItem[];
  mood_trend?: {
    avg_mood: number;
    avg_energy: number;
  };
  focus_sessions?: {
    total_minutes: number;
    sessions: number;
  };
  calendar_data?: Array<{
    date: string;
    completed: number;
    total: number;
  }>;
  [key: string]: any;
};

interface ActivityTabProps {
  dashboard?: DashboardData;
  isLoading: boolean;
  error?: Error;
}

export default function ActivityTab({ dashboard, isLoading, error }: ActivityTabProps) {
  const { colors } = useTheme();

  if (isLoading) {
    return (
      <View style={styles.loadingContainer} accessibilityLabel="Loading activity">
        <Ionicons name="hourglass-outline" size={48} color={colors.textDim} />
        <Text style={[styles.loadingText, { color: colors.textMuted }]}>Loading activity...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer} accessibilityLabel="Error loading activity">
        <Ionicons name="warning-outline" size={48} color={colors.error} />
        <Text style={[styles.errorText, { color: colors.error }]}>Failed to load activity</Text>
        <Text style={[styles.errorSubtext, { color: colors.textMuted }]}>Please try again later</Text>
      </View>
    );
  }

  const performanceWindows = useMemo(() => ({
    best_hour: dashboard?.performance_windows?.best_hour || 9,
    avg_completions: dashboard?.performance_windows?.avg_completions || 0,
  }), [dashboard?.performance_windows]);

  const recentActivity = useMemo(() => 
    dashboard?.recent_activity || [], 
    [dashboard?.recent_activity]
  );

  const moodTrend = useMemo(() => ({
    avg_mood: dashboard?.mood_trend?.avg_mood || 0,
    avg_energy: dashboard?.mood_trend?.avg_energy || 0,
  }), [dashboard?.mood_trend]);

  const focusSessions = useMemo(() => ({
    total_minutes: dashboard?.focus_sessions?.total_minutes || 0,
    sessions: dashboard?.focus_sessions?.sessions || 0,
  }), [dashboard?.focus_sessions]);

// Generate activity calendar (from account creation if available, else last 30 days)
  const calendarDays = useMemo(() => {
    const days: CalendarDay[] = [];
    const today = new Date();

    // Backend may include account creation/join date; keep a safe fallback.
    const createdAtRaw =
      (dashboard as any)?.created_at ??
      (dashboard as any)?.joined_at ??
      (dashboard as any)?.account_created_at;

    const createdAt = createdAtRaw ? new Date(createdAtRaw) : null;

    const minDate =
      createdAt && !Number.isNaN(createdAt.getTime())
        ? createdAt
        : new Date(today.getFullYear(), today.getMonth(), today.getDate() - 29);

    // Normalize to midnight local time to keep date matching stable.
    const start = new Date(minDate);
    start.setHours(0, 0, 0, 0);

    const end = new Date(today);
    end.setHours(0, 0, 0, 0);

    const totalDays =
      Math.min(
        90,
        Math.max(
          0,
          Math.round((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)) + 1
        )
      );

    for (let i = totalDays - 1; i >= 0 && days.length < 30; i--) {
      const date = new Date(end);
      date.setDate(end.getDate() - i);

      const dateString = date.toISOString().split('T')[0];
      const dayData = dashboard?.calendar_data?.find((d) => d.date === dateString);

      // Offline means: explicit missing data OR total=0.
      const completed = dayData?.completed ?? 0;
      const total = dayData?.total ?? 0;

      const intensity = total > 0 ? completed / total : 0;

      days.push({ date, completed, total, intensity });
    }

    return days;
  }, [dashboard?.calendar_data, dashboard]);

  const getActivityStatus = useMemo(() => (day: CalendarDay) => {
    const isToday = new Date().toDateString() === day.date.toDateString();
    const isFuture = day.date > new Date();
    
    if (isFuture) {
      return { type: 'future', color: colors.border + '40', textColor: colors.textDim };
    }
    
    if (day.total === 0) {
      return { type: 'offline', color: colors.red + '80', textColor: '#fff' };
    }
    
    if (day.intensity === 0) {
      return { type: 'no_activity', color: colors.border, textColor: colors.textMuted };
    }
    
    if (day.intensity < 0.25) {
      return { type: 'low', color: colors.yellow + '60', textColor: '#fff' };
    }
    
    if (day.intensity < 0.5) {
      return { type: 'medium_low', color: colors.yellow + '80', textColor: '#fff' };
    }
    
    if (day.intensity < 0.75) {
      return { type: 'medium', color: colors.primary + '80', textColor: '#fff' };
    }
    
    if (day.intensity < 1) {
      return { type: 'high', color: colors.primary, textColor: '#fff' };
    }
    
    return { type: 'perfect', color: colors.green, textColor: '#fff' };
  }, [colors]);

  return (
    <ScrollView 
      style={styles.container} 
      showsVerticalScrollIndicator={false} 
      contentContainerStyle={styles.content}
    >
      {/* 30-Day Calendar */}
      <Card padding="lg" shadow="sm" accessibilityLabel="30-Day Activity Calendar">
        <View style={styles.sectionHeader}>
          <View style={[styles.sectionIcon, { backgroundColor: colors.purple + '18' }]} accessibilityElementsHidden>
            <Ionicons name="calendar" size={18} color={colors.purple} />
          </View>
          <View style={styles.sectionTitleContainer}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>30-Day Activity</Text>
            <Text style={[styles.sectionSubtitle, { color: colors.textMuted }]}>Your consistency map</Text>
          </View>
        </View>

        <View style={styles.calendarContainer}>
          {/* Month label */}
          <View style={styles.monthHeader}>
            <Text style={[styles.monthLabel, { color: colors.text }]}>
              {calendarDays[0]?.date.toLocaleString('default', { month: 'long' })} • {calendarDays[calendarDays.length - 1]?.date.toLocaleString('default', { month: 'long' })}
            </Text>
            <Text style={[styles.monthSubtitle, { color: colors.textMuted }]}>
              30-day view
            </Text>
          </View>
          
          {/* Weekday labels */}
          <View style={styles.weekdayLabels}>
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((label, i) => (
              <Text key={i} style={[styles.weekdayLabel, { color: colors.textMuted }]}>
                {label}
              </Text>
            ))}
          </View>
          
          <View style={[styles.calendarGridContainer, { 
            borderColor: colors.border,
            backgroundColor: colors.surface + '20'
          }]}>
            <View style={styles.calendarGrid}>
              {calendarDays.map((day, index) => {
                const isToday = new Date().toDateString() === day.date.toDateString();
                const status = getActivityStatus(day);
                
                return (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.calendarDay, 
                      { 
                        backgroundColor: status.color,
                        borderWidth: isToday ? 3 : 1,
                        borderColor: isToday ? colors.primary : colors.border,
                      }
                    ]}
                    activeOpacity={0.8}
                    accessibilityLabel={`${day.date.getDate()} ${day.date.toLocaleString('default', { month: 'short' })}: ${status.type === 'offline' ? 'offline day' : status.type === 'future' ? 'future date' : `${day.completed} of ${day.total} tasks completed`}`}
                    accessibilityRole="button"
                    onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})}
                  >
                    <Text style={[styles.calendarDayText, { 
                      color: status.textColor,
                      fontWeight: isToday ? '900' : '700',
                    }]}>
                      {day.date.getDate()}
                    </Text>
                    
                    {/* Status indicator */}
                    {status.type === 'offline' && (
                      <View style={styles.offlineIndicator}>
                        <Ionicons name="wifi-outline" size={8} color="#fff" style={{ opacity: 0.8 }} />
                      </View>
                    )}
                    
                    {status.type === 'perfect' && (
                      <View style={styles.perfectIndicator}>
                        <Ionicons name="checkmark" size={8} color="#fff" />
                      </View>
                    )}
                    
                    {day.intensity > 0 && day.intensity < 1 && (
                      <View style={styles.progressIndicator}>
                        <View style={[styles.progressBar, {
                          width: `${day.intensity * 100}%`,
                          backgroundColor: 'rgba(255,255,255,0.6)'
                        }]} />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>

        <View style={styles.legendRow}>
          <View style={styles.legendItems}>
            <View style={styles.legendItem}>
              <View style={[styles.legendBox, { 
                backgroundColor: colors.red + '80',
                borderColor: colors.border + '60'
              }]} />
              <Text style={[styles.legendText, { color: colors.textMuted }]}>Offline</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendBox, { 
                backgroundColor: colors.border,
                borderColor: colors.border + '60'
              }]} />
              <Text style={[styles.legendText, { color: colors.textMuted }]}>No tasks</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendBox, { 
                backgroundColor: colors.yellow + '60',
                borderColor: colors.border + '60'
              }]} />
              <Text style={[styles.legendText, { color: colors.textMuted }]}>Low</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendBox, { 
                backgroundColor: colors.primary + '80',
                borderColor: colors.border + '60'
              }]} />
              <Text style={[styles.legendText, { color: colors.textMuted }]}>Medium</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendBox, { 
                backgroundColor: colors.green,
                borderColor: colors.border + '60'
              }]} />
              <Text style={[styles.legendText, { color: colors.textMuted }]}>Perfect</Text>
            </View>
          </View>
        </View>
      </Card>

      {/* Performance Windows */}
      <Card padding="lg" shadow="sm" gradient={[colors.blue + '12', colors.blue + '04']} borderColor={colors.blue + '30'}
        accessibilityLabel="Peak Performance"
        accessibilityHint={`Best hour: ${performanceWindows.best_hour}:00, average ${performanceWindows.avg_completions} tasks`}
      >
        <View style={styles.sectionHeader}>
          <View style={[styles.sectionIcon, { backgroundColor: colors.blue + '18' }]} accessibilityElementsHidden>
            <Ionicons name="time" size={18} color={colors.blue} />
          </View>
          <View style={styles.sectionTitleContainer}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Peak Performance</Text>
            <Text style={[styles.sectionSubtitle, { color: colors.textMuted }]}>Your best time</Text>
          </View>
        </View>

        <View style={styles.performanceDisplay}>
          <View style={styles.performanceCircle}>
            <LinearGradient colors={gradients.blue} style={styles.performanceGradient}>
              <Ionicons name="sunny" size={32} color="#fff" />
              <Text style={styles.performanceHour}>{performanceWindows.best_hour}:00</Text>
            </LinearGradient>
          </View>
          <View style={styles.performanceInfo}>
            <Text style={[styles.performanceLabel, { color: colors.textMuted }]}>
              You complete an average of
            </Text>
            <Text style={[styles.performanceValue, { color: colors.blue }]}>
              {performanceWindows.avg_completions} tasks
            </Text>
            <Text style={[styles.performanceLabel, { color: colors.textMuted }]}>
              during this hour
            </Text>
          </View>
        </View>
      </Card>

      {/* Focus Sessions */}
      <Card padding="lg" shadow="sm" accessibilityLabel="Focus Time"
        accessibilityHint={`${focusSessions.total_minutes} minutes across ${focusSessions.sessions} sessions`}
      >
        <View style={styles.sectionHeader}>
          <View style={[styles.sectionIcon, { backgroundColor: colors.primary + '18' }]} accessibilityElementsHidden>
            <Ionicons name="stopwatch" size={18} color={colors.primary} />
          </View>
          <View style={styles.sectionTitleContainer}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Focus Time</Text>
            <Text style={[styles.sectionSubtitle, { color: colors.textMuted }]}>This week</Text>
          </View>
        </View>

        <View style={styles.focusGrid}>
          <View style={[styles.focusCard, { backgroundColor: colors.primary + '15', borderColor: colors.primary + '30' }]}>
            <Ionicons name="time-outline" size={24} color={colors.primary} />
            <Text style={[styles.focusValue, { color: colors.primary }]}>{focusSessions.total_minutes}</Text>
            <Text style={[styles.focusLabel, { color: colors.textMuted }]}>Minutes</Text>
          </View>
          <View style={[styles.focusCard, { backgroundColor: colors.green + '15', borderColor: colors.green + '30' }]}>
            <Ionicons name="checkmark-done-outline" size={24} color={colors.green} />
            <Text style={[styles.focusValue, { color: colors.green }]}>{focusSessions.sessions}</Text>
            <Text style={[styles.focusLabel, { color: colors.textMuted }]}>Sessions</Text>
          </View>
        </View>
      </Card>

      {/* Mood & Energy */}
      <Card padding="lg" shadow="sm" accessibilityLabel="Mood and Energy"
        accessibilityHint={`Mood: ${moodTrend.avg_mood.toFixed(1)}/5, Energy: ${moodTrend.avg_energy.toFixed(1)}/5`}
      >
        <View style={styles.sectionHeader}>
          <View style={[styles.sectionIcon, { backgroundColor: colors.yellow + '18' }]} accessibilityElementsHidden>
            <Ionicons name="happy" size={18} color={colors.yellow} />
          </View>
          <View style={styles.sectionTitleContainer}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Mood & Energy</Text>
            <Text style={[styles.sectionSubtitle, { color: colors.textMuted }]}>Weekly average</Text>
          </View>
        </View>

        <View style={styles.moodGrid}>
          <View style={styles.moodCard}>
            <Text style={[styles.moodLabel, { color: colors.textMuted }]}>Mood</Text>
            <View style={styles.moodDisplay}>
              <LinearGradient colors={['#fbbf24', '#f59e0b']} style={styles.moodCircle}>
                <Text style={styles.moodValue}>{moodTrend.avg_mood.toFixed(1)}</Text>
              </LinearGradient>
              <View style={styles.moodStars}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Ionicons 
                    key={star} 
                    name={star <= moodTrend.avg_mood ? 'star' : 'star-outline'} 
                    size={16} 
                    color={colors.yellow} 
                  />
                ))}
              </View>
            </View>
          </View>
          <View style={styles.moodCard}>
            <Text style={[styles.moodLabel, { color: colors.textMuted }]}>Energy</Text>
            <View style={styles.moodDisplay}>
              <LinearGradient colors={gradients.primary} style={styles.moodCircle}>
                <Text style={styles.moodValue}>{moodTrend.avg_energy.toFixed(1)}</Text>
              </LinearGradient>
              <View style={styles.moodStars}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Ionicons 
                    key={star} 
                    name={star <= moodTrend.avg_energy ? 'flash' : 'flash-outline'} 
                    size={16} 
                    color={colors.primary} 
                  />
                ))}
              </View>
            </View>
          </View>
        </View>
      </Card>

      {/* Recent Activity */}
      {recentActivity.length > 0 && (
        <Card padding="lg" shadow="sm" accessibilityLabel="Recent Activity">
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionIcon, { backgroundColor: colors.green + '18' }]} accessibilityElementsHidden>
              <Ionicons name="list" size={18} color={colors.green} />
            </View>
            <View style={styles.sectionTitleContainer}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Activity</Text>
              <Text style={[styles.sectionSubtitle, { color: colors.textMuted }]}>Latest updates</Text>
            </View>
          </View>

          <View style={styles.activityList}>
            {recentActivity.map((activity: any, index: number) => (
              <View key={index} style={[styles.activityItem, { borderBottomColor: colors.border }]}>
                <View style={[styles.activityDot, { backgroundColor: colors.green }]} />
                <View style={styles.activityContent}>
                  <Text style={[styles.activityText, { color: colors.text }]}>{activity.text}</Text>
                  <Text style={[styles.activityTime, { color: colors.textMuted }]}>{activity.time}</Text>
                </View>
              </View>
            ))}
          </View>
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: spacing.md,
    paddingBottom: 120,
    gap: spacing.md,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  loadingText: {
    fontSize: font.md,
    fontWeight: '600',
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
  },
  errorText: {
    fontSize: font.lg,
    fontWeight: '700',
    textAlign: 'center',
  },
  errorSubtext: {
    fontSize: font.sm,
    textAlign: 'center',
  },

  // Section Header
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  sectionIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitleContainer: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: font.md,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    fontSize: font.xs,
    marginTop: 2,
  },

  // Calendar
  calendarContainer: {
    marginBottom: spacing.lg,
  },
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  monthLabel: {
    fontSize: font.md,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  monthSubtitle: {
    fontSize: font.xs,
    fontWeight: '600',
  },
  weekdayLabels: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  weekdayLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: font.xs,
    fontWeight: '800',
    opacity: 0.8,
  },
  calendarGridContainer: {
    borderRadius: radius.md,
    borderWidth: 2,
    padding: spacing.sm,
    ...shadow.sm,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  calendarDay: {
    width: '13.2%',
    aspectRatio: 1,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    minHeight: 36,
    ...shadow.xs,
  },
  calendarDayText: {
    fontSize: font.sm,
    fontWeight: '700',
    zIndex: 2,
  },
  offlineIndicator: {
    position: 'absolute',
    top: 2,
    right: 2,
    zIndex: 1,
  },
  perfectIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    zIndex: 1,
  },
  progressIndicator: {
    position: 'absolute',
    bottom: 1,
    left: 1,
    right: 1,
    height: 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 1,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 1,
  },
  legendRow: {
    marginTop: spacing.md,
  },
  legendItems: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    gap: spacing.sm,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendBox: {
    width: 12,
    height: 12,
    borderRadius: 3,
    borderWidth: 1,
  },
  legendText: {
    fontSize: font.xs,
    fontWeight: '600',
  },

  // Performance
  performanceDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
  },
  performanceCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    overflow: 'hidden',
  },
  performanceGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    ...shadow.md,
  },
  performanceHour: {
    fontSize: font.xl,
    fontWeight: '900',
    color: '#fff',
  },
  performanceInfo: {
    flex: 1,
    gap: 4,
  },
  performanceLabel: {
    fontSize: font.sm,
  },
  performanceValue: {
    fontSize: font.xxl,
    fontWeight: '900',
    letterSpacing: -1,
  },

  // Focus
  focusGrid: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  focusCard: {
    flex: 1,
    alignItems: 'center',
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.sm,
  },
  focusValue: {
    fontSize: font.xxxl,
    fontWeight: '900',
    letterSpacing: -1.5,
  },
  focusLabel: {
    fontSize: font.sm,
    fontWeight: '600',
  },

  // Mood
  moodGrid: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  moodCard: {
    flex: 1,
    gap: spacing.md,
  },
  moodLabel: {
    fontSize: font.sm,
    fontWeight: '600',
  },
  moodDisplay: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  moodCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.sm,
  },
  moodValue: {
    fontSize: font.xl,
    fontWeight: '900',
    color: '#fff',
  },
  moodStars: {
    flexDirection: 'row',
    gap: 2,
  },

  // Activity
  activityList: {
    gap: spacing.sm,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
  },
  activityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 6,
  },
  activityContent: {
    flex: 1,
    gap: 4,
  },
  activityText: {
    fontSize: font.sm,
    fontWeight: '600',
  },
  activityTime: {
    fontSize: font.xs,
  },
});
