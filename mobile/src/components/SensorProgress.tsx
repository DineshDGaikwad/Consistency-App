/**
 * SensorProgress
 * ─────────────────────────────────────────────────────────────────────────────
 * Inline tracking widget rendered inside TaskCard for tasks with a sensor type.
 *
 * sensor_type === 'steps'  → shows live step count + progress bar (read from props)
 * sensor_type === 'timer'  → start/pause countdown/count-up timer, local state
 * sensor_type === 'reps'   → manual rep counter with + button, local state
 * sensor_type === 'water'  → glass counter with + button, local state
 *
 * Calls onComplete() when target is reached automatically (steps) or when
 * the user taps the finish button (timer, reps, water).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { View, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Svg, { Polyline } from 'react-native-svg';
import { useTheme } from '@/store/ThemeContext';
import { useActivityTracker } from '@/hooks/useActivityTracker';
import { useDistanceTracker } from '@/hooks/useDistanceTracker';
import { useChallengeParticipants } from '@/hooks/useSocial';
import { radius, spacing } from '@/constants/theme';
import { CText } from '@/components/primitives/CText';
import type { SensorConfig, SensorType } from '@/features/tasks/types';
import { useAuthStore } from '@/store/useAuthStore';

interface Props {
  sensorType: SensorType;
  target?: number;
  liveSteps?: number;          // only used when sensorType === 'steps'
  sensorConfig?: SensorConfig;
  onComplete: () => void;
}

// ─── Helpers ───────────────────────────────────────────────────────────────────
function fmtTime(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// ─── Shared progress bar ────────────────────────────────────────────────────────
function ProgressBar({ progress, color }: { progress: number; color: string }) {
  const { colors } = useTheme();
  const animVal = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(animVal, {
      toValue: Math.min(1, Math.max(0, progress)),
      useNativeDriver: false,
      tension: 60,
      friction: 8,
    }).start();
  }, [progress]);

  const width = animVal.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <View style={[bar.track, { backgroundColor: colors.bg2 }]}>
      <Animated.View style={[bar.fill, { backgroundColor: color, width }]} />
    </View>
  );
}

const bar = StyleSheet.create({
  track: { height: 6, borderRadius: 3, overflow: 'hidden', flex: 1 },
  fill:  { height: '100%', borderRadius: 3 },
});

// ─── Steps sensor ───────────────────────────────────────────────────────────────
export function StepsProgress({ target = 10000, liveSteps = 0, onComplete }: { target?: number; liveSteps: number; onComplete: () => void }) {
  const { colors } = useTheme();
  const completedRef = useRef(false);
  const progress = liveSteps / target;
  const pct = Math.min(100, Math.round(progress * 100));

  // Auto-complete when target reached (fire once)
  useEffect(() => {
    if (!completedRef.current && liveSteps >= target) {
      completedRef.current = true;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      onComplete();
    }
  }, [liveSteps, target, onComplete]);

  const isGoalMet = liveSteps >= target;

  return (
    <View style={s.wrapper}>
      <View style={s.row}>
        <Ionicons name="walk" size={16} color={isGoalMet ? colors.success : colors.primary} />
        <CText variant="caption" tone={isGoalMet ? 'success' : 'primary'} style={{ fontVariant: ['tabular-nums'] }}>
          {liveSteps.toLocaleString()} / {target.toLocaleString()} steps
        </CText>
        <View style={{ flex: 1 }} />
        <CText variant="micro" tone="muted">{pct}%</CText>
      </View>
      <ProgressBar progress={progress} color={isGoalMet ? colors.success : colors.primary} />
      {isGoalMet && (
        <CText variant="micro" tone="success" style={{ marginTop: 4 }}>
          Goal reached! Marking complete...
        </CText>
      )}
    </View>
  );
}

function CompetitionStrip({ sensorConfig }: { sensorConfig?: SensorConfig }) {
  const { colors } = useTheme();
  const me = useAuthStore((state) => state.user);
  const { data } = useChallengeParticipants(sensorConfig?.groupId, sensorConfig?.challengeId, !!sensorConfig?.groupId && !!sensorConfig?.challengeId);

  if (!data?.length) return null;

  const top = [...data]
    .sort((a, b) => b.progress - a.progress)
    .slice(0, 3);

  return (
    <View style={[s.leaderboard, { backgroundColor: colors.bg2, borderColor: colors.strokeSubtle }]}> 
      <View style={s.row}>
        <Ionicons name="trophy-outline" size={14} color={colors.warning} />
        <CText variant="micro" tone="muted">Live challenge</CText>
      </View>
      <View style={{ gap: 6 }}>
        {top.map((entry, index) => {
          const mine = entry.user_id === me?.id;
          return (
            <View key={entry.id} style={s.leaderRow}>
              <CText variant="micro" tone={mine ? 'primary' : 'sub'}>{`#${index + 1}`}</CText>
              <CText variant="micro" tone={mine ? 'primary' : 'sub'} numberOfLines={1} style={{ flex: 1 }}>
                {mine ? 'You' : entry.user?.name || `User ${entry.user_id}`}
              </CText>
              <CText variant="micro" tone="muted">{entry.progress}</CText>
            </View>
          );
        })}
      </View>
    </View>
  );
}

// ─── Timer sensor ───────────────────────────────────────────────────────────────
export function TimerProgress({ target = 30, onComplete }: { target?: number; onComplete: () => void }) {
  const { colors } = useTheme();
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const completedRef = useRef(false);

  const targetSecs = target * 60;
  const progress   = elapsed / targetSecs;

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setElapsed((e) => {
          const next = e + 1;
          if (!completedRef.current && next >= targetSecs) {
            completedRef.current = true;
            setRunning(false);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
            onComplete();
          }
          return next;
        });
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [running, targetSecs, onComplete]);

  const toggle = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setRunning((r) => !r);
  };

  const done = elapsed >= targetSecs;

  return (
    <View style={s.wrapper}>
      <View style={s.row}>
        <Ionicons name="timer" size={16} color={done ? colors.success : colors.warning} />
        <CText variant="caption" tone={done ? 'success' : 'warning'} style={{ fontVariant: ['tabular-nums'] }}>
          {fmtTime(elapsed)} / {fmtTime(targetSecs)}
        </CText>
        <View style={{ flex: 1 }} />
        {!done && (
          <TouchableOpacity
            onPress={toggle}
            style={[s.iconBtn, { backgroundColor: running ? colors.error + '22' : colors.success + '22' }]}
          >
            <Ionicons name={running ? 'pause' : 'play'} size={14} color={running ? colors.error : colors.success} />
          </TouchableOpacity>
        )}
      </View>
      <ProgressBar progress={progress} color={done ? colors.success : colors.warning} />
    </View>
  );
}

// ─── Reps sensor ───────────────────────────────────────────────────────────────
export function RepsProgress({ target = 10, onComplete }: { target?: number; onComplete: () => void }) {
  const { colors } = useTheme();
  const [reps, setReps] = useState(0);
  const completedRef = useRef(false);
  const progress = reps / target;

  const increment = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setReps((r) => {
      const next = r + 1;
      if (!completedRef.current && next >= target) {
        completedRef.current = true;
        setTimeout(() => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          onComplete();
        }, 300);
      }
      return next;
    });
  };

  const done = reps >= target;

  return (
    <View style={s.wrapper}>
      <View style={s.row}>
        <Ionicons name="barbell" size={16} color={done ? colors.success : colors.primary2} />
        <CText variant="caption" tone={done ? 'success' : 'sub'}>
          {reps} / {target} reps
        </CText>
        <View style={{ flex: 1 }} />
        {!done && (
          <TouchableOpacity
            onPress={increment}
            style={[s.iconBtn, { backgroundColor: colors.primary2 + '22' }]}
          >
            <Ionicons name="add" size={16} color={colors.primary2} />
          </TouchableOpacity>
        )}
      </View>
      <ProgressBar progress={progress} color={done ? colors.success : colors.primary2} />
    </View>
  );
}

// ─── Water sensor ──────────────────────────────────────────────────────────────
export function WaterProgress({ target = 8, onComplete }: { target?: number; onComplete: () => void }) {
  const { colors } = useTheme();
  const [glasses, setGlasses] = useState(0);
  const completedRef = useRef(false);
  const progress = glasses / target;

  const add = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setGlasses((g) => {
      const next = g + 1;
      if (!completedRef.current && next >= target) {
        completedRef.current = true;
        setTimeout(() => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          onComplete();
        }, 300);
      }
      return next;
    });
  };

  const done = glasses >= target;
  // Build glass icon row (max 8 shown, scaled for larger targets)
  const displayMax = Math.min(target, 8);
  const filled = Math.round((glasses / target) * displayMax);

  return (
    <View style={s.wrapper}>
      <View style={s.row}>
        <View style={s.glassRow}>
          {Array.from({ length: displayMax }).map((_, i) => (
            <Ionicons
              key={i}
              name={i < filled ? 'water' : 'water-outline'}
              size={14}
              color={i < filled ? '#60a5fa' : colors.textMuted ?? colors.textSub}
              style={{ marginRight: 2 }}
            />
          ))}
        </View>
        <View style={{ flex: 1 }} />
        <CText variant="micro" tone="muted">{glasses}/{target}</CText>
        {!done && (
          <TouchableOpacity
            onPress={add}
            style={[s.iconBtn, { backgroundColor: '#60a5fa22', marginLeft: 6 }]}
          >
            <Ionicons name="add" size={16} color="#60a5fa" />
          </TouchableOpacity>
        )}
      </View>
      <ProgressBar progress={progress} color={done ? colors.success : '#60a5fa'} />
    </View>
  );
}

export function ActiveProgress({ target = 20, onComplete, sensorConfig }: { target?: number; onComplete: () => void; sensorConfig?: SensorConfig }) {
  const { colors } = useTheme();
  const completedRef = useRef(false);
  const { activeSeconds, activeMinutes, isMoving, isPaused, isTracking } = useActivityTracker({
    enabled: true,
    threshold: sensorConfig?.minActiveMagnitude,
    autoPauseSeconds: sensorConfig?.autoPauseSeconds,
  });
  const progress = activeSeconds / (target * 60);

  useEffect(() => {
    if (!completedRef.current && activeSeconds >= target * 60) {
      completedRef.current = true;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      onComplete();
    }
  }, [activeSeconds, target, onComplete]);

  return (
    <View style={s.wrapper}>
      <View style={s.row}>
        <Ionicons name={isMoving ? 'pulse' : 'pause-circle-outline'} size={16} color={isMoving ? colors.success : colors.textSub} />
        <CText variant="caption" tone={isMoving ? 'success' : 'sub'}>
          {activeMinutes} / {target} active min
        </CText>
        <View style={{ flex: 1 }} />
        <SurfacePill toneColor={isMoving ? colors.success : isPaused ? colors.warning : colors.info} label={isMoving ? 'Moving' : isPaused ? 'Auto-paused' : isTracking ? 'Ready' : 'Idle'} />
      </View>
      <ProgressBar progress={progress} color={colors.success} />
    </View>
  );
}

function RouteTrace({ route }: { route: Array<{ latitude: number; longitude: number }> }) {
  const { colors } = useTheme();
  const points = useMemo(() => {
    if (route.length < 2) return '';
    const latMin = Math.min(...route.map((point) => point.latitude));
    const latMax = Math.max(...route.map((point) => point.latitude));
    const lonMin = Math.min(...route.map((point) => point.longitude));
    const lonMax = Math.max(...route.map((point) => point.longitude));
    const latSpan = Math.max(latMax - latMin, 0.00001);
    const lonSpan = Math.max(lonMax - lonMin, 0.00001);
    return route.map((point) => {
      const x = ((point.longitude - lonMin) / lonSpan) * 176 + 8;
      const y = 48 - ((point.latitude - latMin) / latSpan) * 40;
      return `${x},${y}`;
    }).join(' ');
  }, [route]);

  if (!points) return null;

  return (
    <View style={[s.routeCard, { backgroundColor: colors.bg2, borderColor: colors.strokeSubtle }]}> 
      <Svg width="192" height="56" viewBox="0 0 192 56">
        <Polyline points={points} fill="none" stroke={colors.info} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      </Svg>
    </View>
  );
}

export function DistanceProgress({ target = 5, onComplete, sensorConfig }: { target?: number; onComplete: () => void; sensorConfig?: SensorConfig }) {
  const { colors } = useTheme();
  const completedRef = useRef(false);
  const { distanceKm, route, isTracking, isPaused, permissionDenied } = useDistanceTracker({
    enabled: true,
    autoPauseSeconds: sensorConfig?.autoPauseSeconds,
  });
  const progress = distanceKm / target;

  useEffect(() => {
    if (!completedRef.current && distanceKm >= target) {
      completedRef.current = true;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      onComplete();
    }
  }, [distanceKm, target, onComplete]);

  return (
    <View style={s.wrapper}>
      <View style={s.row}>
        <Ionicons name="navigate-outline" size={16} color={colors.info} />
        <CText variant="caption" tone="primary">
          {distanceKm.toFixed(2)} / {target.toFixed(1)} km
        </CText>
        <View style={{ flex: 1 }} />
        <SurfacePill toneColor={permissionDenied ? colors.error : isPaused ? colors.warning : colors.info} label={permissionDenied ? 'No GPS' : isPaused ? 'Paused' : isTracking ? 'Tracking' : 'Idle'} />
      </View>
      <ProgressBar progress={progress} color={colors.info} />
      {sensorConfig?.routeTraceEnabled !== false && <RouteTrace route={route} />}
    </View>
  );
}

export function HeartRateProgress({ target = 20, sensorConfig }: { target?: number; onComplete: () => void; sensorConfig?: SensorConfig }) {
  const { colors } = useTheme();
  const zone = sensorConfig?.heartRateZone;

  return (
    <View style={s.wrapper}>
      <View style={s.row}>
        <Ionicons name="heart-outline" size={16} color={colors.error} />
        <CText variant="caption" tone="sub">
          {zone ? `Zone ${zone.min}-${zone.max} BPM · ${target} min` : 'Heart-rate zone task'}
        </CText>
      </View>
      <View style={[s.blockedCard, { backgroundColor: colors.bg2, borderColor: colors.strokeSubtle }]}> 
        <CText variant="micro" tone="muted">
          Camera-based PPG needs native frame sampling. The task config is stored, but live BPM detection still needs a custom native module beyond the current Expo setup.
        </CText>
      </View>
    </View>
  );
}

function SurfacePill({ toneColor, label }: { toneColor: string; label: string }) {
  return (
    <View style={[s.pill, { backgroundColor: toneColor + '22' }]}> 
      <CText variant="micro" style={{ color: toneColor }}>{label}</CText>
    </View>
  );
}

// ─── Dispatcher ─────────────────────────────────────────────────────────────────
export default function SensorProgress({ sensorType, target, liveSteps = 0, sensorConfig, onComplete }: Props) {
  if (sensorType === 'none' || !sensorType) return null;
  if (sensorType === 'steps')  return (
    <View>
      <StepsProgress target={target} liveSteps={liveSteps} onComplete={onComplete} />
      <CompetitionStrip sensorConfig={sensorConfig} />
    </View>
  );
  if (sensorType === 'timer')  return <TimerProgress target={target} onComplete={onComplete} />;
  if (sensorType === 'reps')   return <RepsProgress  target={target} onComplete={onComplete} />;
  if (sensorType === 'water')  return <WaterProgress target={target} onComplete={onComplete} />;
  if (sensorType === 'active') return <ActiveProgress target={target} sensorConfig={sensorConfig} onComplete={onComplete} />;
  if (sensorType === 'distance') return <DistanceProgress target={target} sensorConfig={sensorConfig} onComplete={onComplete} />;
  if (sensorType === 'heart_rate') return <HeartRateProgress target={target} sensorConfig={sensorConfig} onComplete={onComplete} />;
  return null;
}

const s = StyleSheet.create({
  wrapper:  { gap: spacing[2], marginTop: spacing[3] },
  row:      { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  iconBtn:  { width: 28, height: 28, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  glassRow: { flexDirection: 'row', alignItems: 'center' },
  pill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.pill },
  routeCard: { borderWidth: 1, borderRadius: radius.md, padding: spacing[2], marginTop: spacing[1] },
  leaderboard: { marginTop: spacing[2], borderRadius: radius.md, borderWidth: 1, padding: spacing[2], gap: spacing[2] },
  leaderRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  blockedCard: { borderWidth: 1, borderRadius: radius.md, padding: spacing[3] },
});
