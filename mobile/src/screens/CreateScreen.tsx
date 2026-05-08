import { useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/store/ThemeContext';
import { useCreateTask } from '@/features/tasks/hooks/useTasks';
import type { ScheduleType, SensorType, TaskCreate } from '@/features/tasks/types';
import { useAISuggest } from '@/hooks/useAISuggest';
import { detectSensorType, detectTarget } from '@/hooks/useTaskSensor';
import { ROUTINE_BUNDLES, getRoutineBundle } from '@/features/tasks/routines';
import { CText } from '@/components/primitives/CText';
import { Surface } from '@/components/primitives/Surface';
import { radius, shadow, spacing } from '@/constants/theme';

const DIFF = [
  { v: 1, label: 'Tiny', hint: '2–5 min', icon: 'leaf', tint: '#2EE59D' },
  { v: 2, label: 'Light', hint: '5–10 min', icon: 'sparkles', tint: '#52B6FF' },
  { v: 3, label: 'Steady', hint: '15–25 min', icon: 'barbell', tint: '#FFC14D' },
  { v: 4, label: 'Hard', hint: '30–45 min', icon: 'flame', tint: '#FF5C9A' },
  { v: 5, label: 'Boss', hint: '60+ min', icon: 'rocket', tint: '#FF4D6D' },
] as const;

const CATS = [
  { id: 'focus', label: 'Focus', icon: 'eye' },
  { id: 'move', label: 'Move', icon: 'walk' },
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'mind', label: 'Mind', icon: 'leaf' },
  { id: 'fuel', label: 'Fuel', icon: 'restaurant' },
  { id: 'sleep', label: 'Rest', icon: 'moon' },
] as const;

const SCHEDULES: Array<{ id: ScheduleType; label: string; hint: string }> = [
  { id: 'one_time', label: 'One time', hint: 'Single completion' },
  { id: 'daily', label: 'Daily', hint: 'Every day' },
  { id: 'weekly', label: 'Weekly', hint: 'Every week' },
  { id: 'monthly', label: 'Monthly', hint: 'Longer recurring cycle' },
  { id: 'yearly', label: 'Yearly', hint: 'Big horizon anchor' },
];

const QUICK_STARTS: Array<{
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  accent: string;
  template: Partial<TaskCreate> & { category?: (typeof CATS)[number]['id'] };
}> = [
  {
    label: 'Morning reset',
    icon: 'sunny-outline',
    accent: '#52B6FF',
    template: {
      title: 'Morning walk reset',
      description: 'A short walk before messages and noise take over.',
      difficulty: 2,
      estimated_minutes: 25,
      schedule_type: 'daily',
      sensor_type: 'steps',
      target: 4000,
      category: 'move',
    },
  },
  {
    label: 'Deep work',
    icon: 'flash-outline',
    accent: '#7C5CFF',
    template: {
      title: 'Phone-free focus sprint',
      description: 'One protected block with notifications off.',
      difficulty: 3,
      estimated_minutes: 45,
      schedule_type: 'daily',
      sensor_type: 'timer',
      target: 45,
      category: 'focus',
    },
  },
  {
    label: 'Home reset',
    icon: 'home-outline',
    accent: '#2EE59D',
    template: {
      title: '10 minute home reset',
      description: 'Kitchen, desk, or room reset before it grows.',
      difficulty: 2,
      estimated_minutes: 10,
      schedule_type: 'daily',
      sensor_type: 'timer',
      target: 10,
      category: 'home',
    },
  },
  {
    label: 'Weekly review',
    icon: 'journal-outline',
    accent: '#FFC14D',
    template: {
      title: 'Weekly scorecard review',
      description: 'Review what worked, what slipped, and what changes next.',
      difficulty: 3,
      estimated_minutes: 30,
      schedule_type: 'weekly',
      sensor_type: 'none',
      category: 'mind',
    },
  },
];

const SENSORS: Array<{ id: SensorType; label: string; icon: string; hint: string }> = [
  { id: 'none', label: 'Manual', icon: 'checkmark-circle-outline', hint: 'Mark yourself' },
  { id: 'steps', label: 'Steps', icon: 'walk-outline', hint: 'Pedometer' },
  { id: 'distance', label: 'Distance', icon: 'navigate-outline', hint: 'GPS run/ride' },
  { id: 'active', label: 'Active', icon: 'pulse-outline', hint: 'Movement time' },
  { id: 'timer', label: 'Timer', icon: 'timer-outline', hint: 'Countdown' },
  { id: 'reps', label: 'Reps', icon: 'barbell-outline', hint: 'Tap counter' },
  { id: 'water', label: 'Water', icon: 'water-outline', hint: 'Glass count' },
  { id: 'heart_rate', label: 'HR Zone', icon: 'heart-outline', hint: 'Experimental' },
];

const TASK_PATTERNS: Array<{
  label: string;
  keywords: string[];
  category: (typeof CATS)[number]['id'];
  preferredSensor: SensorType;
  hint: string;
}> = [
  {
    label: 'Run or walk mission',
    keywords: ['run', 'running', 'walk', 'walking', 'jog', 'hike', 'ride', 'cycle'],
    category: 'move',
    preferredSensor: 'distance',
    hint: 'Builds a movement-first form with distance or steps tracking.',
  },
  {
    label: 'Cooking mission',
    keywords: ['cook', 'cooking', 'meal', 'prep', 'recipe', 'kitchen', 'bake'],
    category: 'fuel',
    preferredSensor: 'timer',
    hint: 'Switches to a prep-style timer flow instead of sport tracking.',
  },
  {
    label: 'Cleaning mission',
    keywords: ['clean', 'cleaning', 'laundry', 'dishes', 'organize', 'tidy', 'mop', 'sweep'],
    category: 'home',
    preferredSensor: 'timer',
    hint: 'Defaults to time-boxed home routines for chores and resets.',
  },
  {
    label: 'Focus mission',
    keywords: ['study', 'read', 'focus', 'write', 'project', 'deep work'],
    category: 'focus',
    preferredSensor: 'timer',
    hint: 'Keeps the form tuned for sessions, not physical tracking.',
  },
  {
    label: 'Recovery mission',
    keywords: ['sleep', 'bed', 'nap', 'rest', 'recover', 'stretch', 'meditate'],
    category: 'sleep',
    preferredSensor: 'none',
    hint: 'Uses simple completion or time-based tracking for recovery tasks.',
  },
];

function detectTaskPattern(title: string, description?: string) {
  const text = `${title} ${description ?? ''}`.toLowerCase();
  return TASK_PATTERNS.find((pattern) => pattern.keywords.some((keyword) => text.includes(keyword)));
}

export function CreateScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const createTaskMutation = useCreateTask();
  const { mutate: createTask, isPending } = createTaskMutation;

  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [difficulty, setDifficulty] = useState<number>(3);
  const [minutes, setMinutes] = useState<number>(25);
  const [category, setCategory] = useState<(typeof CATS)[number]['id']>('focus');
  const [categoryTouched, setCategoryTouched] = useState(false);
  const [error, setError] = useState<string>('');
  const [schedule, setSchedule] = useState<ScheduleType>('daily');
  const [sensorType, setSensorType] = useState<SensorType>('none');
  const [sensorTouched, setSensorTouched] = useState(false);
  const [targetInput, setTargetInput] = useState('');
  const [groupIdInput, setGroupIdInput] = useState('');
  const [challengeIdInput, setChallengeIdInput] = useState('');
  const [hrMin, setHrMin] = useState('120');
  const [hrMax, setHrMax] = useState('145');
  const [selectedBundleId, setSelectedBundleId] = useState<string | null>(null);

  const inputRef = useRef<TextInput>(null);
  const { data: ai, isFetching } = useAISuggest(title, notes);
  const suggestions = useMemo(() => (ai?.suggestions?.length ? ai.suggestions.slice(0, 6) : []), [ai]);
  const detectedSensor = useMemo(() => detectSensorType(title, notes), [title, notes]);
  const detectedTarget = useMemo(() => detectTarget(title, notes), [title, notes]);
  const detectedPattern = useMemo(() => detectTaskPattern(title, notes), [title, notes]);
  const selectedBundle = useMemo(() => getRoutineBundle(selectedBundleId), [selectedBundleId]);
  const currentScheduleLabel = SCHEDULES.find((item) => item.id === schedule)?.label ?? schedule;
  const currentCategoryLabel = CATS.find((item) => item.id === category)?.label ?? 'Mission';
  const currentSensorLabel = SENSORS.find((item) => item.id === sensorType)?.label ?? 'Manual';

  const applyTemplate = (template?: Partial<TaskCreate> & { category?: (typeof CATS)[number]['id'] }) => {
    if (!template) return;
    setSelectedBundleId(null);
    if (template.title) setTitle(template.title);
    if (template.description) setNotes(template.description);
    if (template.difficulty) setDifficulty(template.difficulty);
    if (template.estimated_minutes) setMinutes(template.estimated_minutes);
    if (template.schedule_type) setSchedule(template.schedule_type);
    if (template.sensor_type) setSensorType(template.sensor_type);
    if (template.target) setTargetInput(String(template.target));
    if (template.category) {
      setCategoryTouched(true);
      setCategory(template.category);
    }
  };

  const applyBundle = (bundleId: string) => {
    const bundle = getRoutineBundle(bundleId);
    if (!bundle) return;
    setSelectedBundleId((current) => current === bundleId ? null : bundleId);
    setTitle(bundle.label);
    setNotes(bundle.subtitle);
    setError('');
  };

  useEffect(() => {
    const bundleId = route.params?.bundleId as string | undefined;
    const template = route.params?.template as Partial<TaskCreate> | undefined;
    if (bundleId) {
      applyBundle(bundleId);
      return;
    }
    applyTemplate(template);
  }, [route.params]);

  useEffect(() => {
    if (!title.trim()) return;
    if (!categoryTouched && detectedPattern?.category) {
      setCategory(detectedPattern.category);
    }
    if (!sensorTouched) {
      if (detectedPattern?.preferredSensor && detectedPattern.preferredSensor !== sensorType) {
        setSensorType(detectedPattern.preferredSensor);
      } else if (sensorType === 'none' && detectedSensor !== 'none') {
        setSensorType(detectedSensor);
      }
    }
    if (!targetInput && detectedTarget) {
      setTargetInput(String(detectedTarget));
    }
  }, [categoryTouched, detectedPattern, detectedSensor, detectedTarget, sensorTouched, sensorType, targetInput, title]);

  const commit = async () => {
    if (selectedBundle) {
      try {
        setError('');
        for (const routineTask of selectedBundle.tasks) {
          await createTaskMutation.mutateAsync(routineTask);
        }
        nav.navigate('Today');
      } catch {
        setError('Could not create this bundle. Check connection and try again.');
      }
      return;
    }

    if (!title.trim()) {
      setError('Name the mission.');
      inputRef.current?.focus();
      return;
    }

    const parsedTarget = targetInput ? Number(targetInput) : undefined;
    if (sensorType !== 'none' && (!parsedTarget || parsedTarget <= 0)) {
      setError('Set a target for this tracked mission.');
      return;
    }

    if (sensorType === 'heart_rate' && (!Number(hrMin) || !Number(hrMax))) {
      setError('Add a valid BPM zone range.');
      return;
    }

    const sensorConfig: TaskCreate['sensor_config'] = sensorType === 'none' ? undefined : {
      targetUnit:
        sensorType === 'steps' ? 'steps' :
        sensorType === 'timer' ? 'minutes' :
        sensorType === 'active' ? 'activity_minutes' :
        sensorType === 'reps' ? 'reps' :
        sensorType === 'water' ? 'glasses' :
        sensorType === 'distance' ? 'km' :
        'bpm_zone',
      groupId: groupIdInput ? Number(groupIdInput) : undefined,
      challengeId: challengeIdInput ? Number(challengeIdInput) : undefined,
      earlyWindowHour: sensorType === 'steps' ? 10 : undefined,
      morningTemplateTitle: sensorType === 'steps' ? 'Morning walk reset' : undefined,
      streakProtectThreshold: sensorType === 'steps' ? 8000 : undefined,
      routeTraceEnabled: sensorType === 'distance',
      autoPauseSeconds: sensorType === 'distance' || sensorType === 'active' ? 10 : undefined,
      heartRateZone: sensorType === 'heart_rate' ? { min: Number(hrMin), max: Number(hrMax) } : undefined,
    };

    setError('');
    createTask(
      {
        title: title.trim(),
        description: notes.trim() ? notes.trim() : undefined,
        difficulty,
        schedule_type: schedule,
        estimated_minutes: minutes,
        target: parsedTarget,
        sensor_type: sensorType,
        sensor_config: sensorConfig,
      },
      {
        onSuccess: () => {
          nav.navigate('Today');
        },
        onError: () => {
          setError('Could not create. Check connection.');
        },
      }
    );
  };

  return (
    <View style={[s.container, { backgroundColor: colors.bg0 }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[s.scroll, { paddingTop: insets.top + spacing[3], paddingBottom: insets.bottom + 100 }]}>
          <Surface layer="bg1" rounded="xl" border style={s.hero}>
            <LinearGradient colors={[colors.primaryWash, 'transparent']} style={StyleSheet.absoluteFill} />
            <CText variant="sectionLabel" tone="primary">New mission</CText>
            <CText variant="heroTitle" style={{ marginTop: spacing[1] }}>Make it inevitable.</CText>
            <CText variant="caption" tone="sub" style={{ marginTop: spacing[1] }}>
              Minimal input. Maximum follow-through.
            </CText>
          </Surface>

          <Surface layer="bg1" rounded="xl" border style={s.block}>
            <View style={s.blockHeader}>
              <CText variant="sectionLabel" tone="muted">Quick starts</CText>
              <CText variant="micro" tone="muted">Tap once to prefill a loved routine.</CText>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingTop: spacing[2] }}>
              {QUICK_STARTS.map((preset) => (
                <TouchableOpacity
                  key={preset.label}
                  onPress={() => applyTemplate(preset.template)}
                  style={[s.quickStart, { borderColor: colors.strokeSubtle, backgroundColor: colors.bg2 }]}
                >
                  <View style={[s.quickStartIcon, { backgroundColor: `${preset.accent}20` }]}>
                    <Ionicons name={preset.icon} size={16} color={preset.accent} />
                  </View>
                  <View style={{ gap: 4 }}>
                    <CText variant="micro" tone="sub">{preset.label}</CText>
                    <CText variant="micro" tone="muted" numberOfLines={2} style={{ maxWidth: 130 }}>
                      {preset.template.title}
                    </CText>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </Surface>

          <Surface layer="bg1" rounded="xl" border style={s.block}>
            <View style={s.blockHeader}>
              <CText variant="sectionLabel" tone="muted">Routine bundles</CText>
              <CText variant="micro" tone="muted">Create linked missions in one move.</CText>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingTop: spacing[2] }}>
              {ROUTINE_BUNDLES.map((bundle) => {
                const selected = selectedBundleId === bundle.id;
                return (
                  <TouchableOpacity
                    key={bundle.id}
                    onPress={() => applyBundle(bundle.id)}
                    style={[
                      s.bundleCard,
                      {
                        borderColor: selected ? colors.primary : colors.strokeSubtle,
                        backgroundColor: selected ? colors.primaryWash : colors.bg2,
                      },
                    ]}
                  >
                    <View style={[s.quickStartIcon, { backgroundColor: `${bundle.accent}20` }]}>
                      <Ionicons name={bundle.icon as any} size={16} color={bundle.accent} />
                    </View>
                    <View style={{ gap: 4 }}>
                      <CText variant="micro" tone={selected ? 'primary' : 'sub'}>{bundle.label}</CText>
                      <CText variant="micro" tone="muted" numberOfLines={2} style={{ maxWidth: 190 }}>
                        {bundle.subtitle}
                      </CText>
                    </View>
                    <View style={[s.bundleBadge, { backgroundColor: colors.bg0 }]}> 
                      <CText variant="micro" tone="muted">{bundle.tasks.length} tasks</CText>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            {selectedBundle ? (
              <View style={[s.bundlePreview, { borderColor: colors.primaryBorder, backgroundColor: colors.primaryWash }]}> 
                <CText variant="micro" tone="primary">Bundle preview</CText>
                {selectedBundle.tasks.map((task, index) => (
                  <View key={`${selectedBundle.id}-${index}`} style={s.bundlePreviewRow}>
                    <Ionicons name="checkmark-circle-outline" size={14} color={colors.primary} />
                    <CText variant="caption" style={{ flex: 1 }}>{task.title}</CText>
                  </View>
                ))}
              </View>
            ) : null}
          </Surface>

          <Surface layer="bg1" rounded="xl" border style={s.block}>
            <CText variant="sectionLabel" tone="muted">Title</CText>
            <View style={[s.inputWrap, { borderColor: colors.strokeSubtle }]}>
              <Ionicons name="create-outline" size={18} color={colors.textMuted} />
              <TextInput
                ref={inputRef}
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. 25m deep work, phone away"
                placeholderTextColor={colors.textMuted}
                style={[s.input, { color: colors.text }]}
                autoFocus
                returnKeyType="done"
              />
            </View>

            {suggestions.length ? (
              <View style={{ marginTop: spacing[3], gap: spacing[2] }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Ionicons name="sparkles" size={16} color={colors.primary2} />
                  <CText variant="micro" tone="sub">AI suggestions</CText>
                  {isFetching ? <CText variant="micro" tone="muted">…</CText> : null}
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                  {suggestions.map((sugg: string, idx: number) => (
                    <TouchableOpacity
                      key={idx}
                      onPress={() => {
                        null;
                        setTitle(sugg);
                      }}
                      style={[s.sugg, { borderColor: colors.strokeSubtle, backgroundColor: colors.bg2 }]}
                    >
                      <CText variant="caption" tone="sub" numberOfLines={2} style={{ maxWidth: 220 }}>
                        {sugg}
                      </CText>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            ) : null}

            {detectedPattern ? (
              <Surface layer="bg2" rounded="lg" border style={[s.modeCard, { borderColor: colors.primaryBorder }]}> 
                <View style={s.modeHeader}>
                  <Ionicons name="sparkles-outline" size={16} color={colors.primary} />
                  <CText variant="micro" tone="primary">Adaptive task mode</CText>
                </View>
                <CText variant="caption">{detectedPattern.label}</CText>
                <CText variant="micro" tone="sub">{detectedPattern.hint}</CText>
              </Surface>
            ) : null}
          </Surface>

          <Surface layer="bg1" rounded="xl" border style={s.block}>
            <CText variant="sectionLabel" tone="muted">Category</CText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingTop: spacing[2] }}>
              {CATS.map((c) => {
                const on = c.id === category;
                return (
                  <TouchableOpacity
                    key={c.id}
                    onPress={() => {
                      setCategoryTouched(true);
                      setCategory(c.id);
                    }}
                    style={[
                      s.chip,
                      { borderColor: on ? colors.primary : colors.strokeSubtle, backgroundColor: on ? colors.primaryWash : colors.bg2 },
                    ]}
                  >
                    <Ionicons name={`${c.icon}-outline` as any} size={16} color={on ? colors.primary : colors.textMuted} />
                    <CText variant="micro" tone={on ? 'primary' : 'sub'}>{c.label}</CText>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </Surface>

          <Surface layer="bg1" rounded="xl" border style={s.block}>
            <CText variant="sectionLabel" tone="muted">Difficulty</CText>
            <View style={s.diffGrid}>
              {DIFF.map((d) => {
                const on = d.v === difficulty;
                return (
                  <TouchableOpacity
                    key={d.v}
                    onPress={() => {
                      null;
                      setDifficulty(d.v);
                      setMinutes(d.v <= 2 ? 10 : d.v === 3 ? 25 : d.v === 4 ? 45 : 60);
                    }}
                    style={[
                      s.diff,
                      {
                        borderColor: on ? colors.primary : colors.strokeSubtle,
                        backgroundColor: on ? colors.primaryWash : colors.bg2,
                      },
                    ]}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Ionicons name={d.icon as any} size={16} color={on ? colors.primary : colors.textMuted} />
                      <CText variant="micro" tone={on ? 'primary' : 'sub'}>{d.label}</CText>
                    </View>
                    <CText variant="micro" tone="muted">{d.hint}</CText>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TouchableOpacity
              style={[s.advancedBtn, { borderColor: colors.strokeSubtle, backgroundColor: colors.bg2 }]}
            >
              <Ionicons name="layers-outline" size={16} color={colors.textSub} />
              <CText variant="micro" tone="sub">{selectedBundle ? `${selectedBundle.tasks.length} tasks · bundle mode` : `${minutes}m · ${currentScheduleLabel} · ${currentCategoryLabel} · ${currentSensorLabel}`}</CText>
            </TouchableOpacity>
          </Surface>

          <Surface layer="bg1" rounded="xl" border style={s.block}>
            <View style={s.blockHeader}>
              <CText variant="sectionLabel" tone="muted">Recurrence</CText>
              <CText variant="micro" tone="muted">Choose the rhythm that matches real life.</CText>
            </View>
            <View style={s.sheetRow}>
              {SCHEDULES.map((item) => {
                const on = item.id === schedule;
                return (
                  <TouchableOpacity
                    key={item.id}
                    onPress={() => {
                      setError('');
                      setSchedule(item.id);
                    }}
                    style={[
                      s.scheduleCard,
                      {
                        borderColor: on ? colors.primary : colors.strokeSubtle,
                        backgroundColor: on ? colors.primaryWash : colors.bg2,
                      },
                    ]}
                  >
                    <View style={s.scheduleHead}>
                      <CText variant="micro" tone={on ? 'primary' : 'sub'}>{item.label}</CText>
                    </View>
                    <CText variant="micro" tone="muted">{item.hint}</CText>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Surface>

          <Surface layer="bg1" rounded="xl" border style={s.block}>
            <View style={s.blockHeader}>
              <CText variant="sectionLabel" tone="muted">Mission summary</CText>
              <CText variant="micro" tone="muted">Live preview of the routine you are shaping.</CText>
            </View>
            <View style={s.summaryRow}>
              {[
                selectedBundle ? `${selectedBundle.tasks.length} tasks` : `${minutes} min`,
                currentScheduleLabel,
                selectedBundle ? 'Bundle' : currentCategoryLabel,
                selectedBundle ? selectedBundle.label : currentSensorLabel,
              ].map((item) => (
                <View key={item} style={[s.summaryPill, { backgroundColor: colors.bg2, borderColor: colors.strokeSubtle }]}> 
                  <CText variant="micro" tone="sub">{item}</CText>
                </View>
              ))}
            </View>
            <CText variant="caption" tone="sub" style={{ marginTop: spacing[2] }}>
              {selectedBundle
                ? 'This bundle creates a linked routine so you can start from structure instead of assembling single tasks.'
                : sensorType === 'none'
                  ? 'This mission will rely on a clean self-check to keep it frictionless.'
                  : `This mission will be tracked with ${currentSensorLabel.toLowerCase()} so progress stays visible.`}
            </CText>
          </Surface>

          <Surface layer="bg1" rounded="xl" border style={s.block}>
            <View style={s.blockHeader}>
              <CText variant="sectionLabel" tone="muted">Tracking</CText>
              {detectedSensor !== 'none' && (
                <CText variant="micro" tone="muted">AI sees: {detectedSensor}</CText>
              )}
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingTop: spacing[2] }}>
              {SENSORS.map((sensor) => {
                const on = sensor.id === sensorType;
                return (
                  <TouchableOpacity
                    key={sensor.id}
                    onPress={() => {
                      setSensorTouched(true);
                      setSensorType(sensor.id);
                    }}
                    style={[
                      s.sensorChip,
                      {
                        borderColor: on ? colors.primary : colors.strokeSubtle,
                        backgroundColor: on ? colors.primaryWash : colors.bg2,
                      },
                    ]}
                  >
                    <Ionicons name={sensor.icon as any} size={16} color={on ? colors.primary : colors.textMuted} />
                    <View>
                      <CText variant="micro" tone={on ? 'primary' : 'sub'}>{sensor.label}</CText>
                      <CText variant="micro" tone="muted">{sensor.hint}</CText>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {sensorType !== 'none' && (
              <View style={{ gap: spacing[2], marginTop: spacing[3] }}>
                <View style={[s.inputWrap, { borderColor: colors.strokeSubtle }]}>
                  <Ionicons name="flag-outline" size={18} color={colors.textMuted} />
                  <TextInput
                    value={targetInput}
                    onChangeText={setTargetInput}
                    placeholder={sensorType === 'distance' ? 'e.g. 5 (km)' : sensorType === 'steps' ? 'e.g. 10000' : sensorType === 'active' ? 'e.g. 20 minutes' : 'Set target'}
                    placeholderTextColor={colors.textMuted}
                    keyboardType="numeric"
                    style={[s.input, { color: colors.text }]}
                  />
                </View>

                {(sensorType === 'steps' || sensorType === 'distance') && (
                  <View style={s.inlineGrid}>
                    <View style={[s.inlineCell, s.inputWrap, { borderColor: colors.strokeSubtle }]}>
                      <Ionicons name="people-outline" size={16} color={colors.textMuted} />
                      <TextInput
                        value={groupIdInput}
                        onChangeText={setGroupIdInput}
                        placeholder="Group ID"
                        placeholderTextColor={colors.textMuted}
                        keyboardType="numeric"
                        style={[s.input, { color: colors.text }]}
                      />
                    </View>
                    <View style={[s.inlineCell, s.inputWrap, { borderColor: colors.strokeSubtle }]}>
                      <Ionicons name="trophy-outline" size={16} color={colors.textMuted} />
                      <TextInput
                        value={challengeIdInput}
                        onChangeText={setChallengeIdInput}
                        placeholder="Challenge ID"
                        placeholderTextColor={colors.textMuted}
                        keyboardType="numeric"
                        style={[s.input, { color: colors.text }]}
                      />
                    </View>
                  </View>
                )}

                {sensorType === 'heart_rate' && (
                  <View style={s.inlineGrid}>
                    <View style={[s.inlineCell, s.inputWrap, { borderColor: colors.strokeSubtle }]}>
                      <Ionicons name="heart-outline" size={16} color={colors.textMuted} />
                      <TextInput
                        value={hrMin}
                        onChangeText={setHrMin}
                        placeholder="Min BPM"
                        placeholderTextColor={colors.textMuted}
                        keyboardType="numeric"
                        style={[s.input, { color: colors.text }]}
                      />
                    </View>
                    <View style={[s.inlineCell, s.inputWrap, { borderColor: colors.strokeSubtle }]}>
                      <Ionicons name="heart-half-outline" size={16} color={colors.textMuted} />
                      <TextInput
                        value={hrMax}
                        onChangeText={setHrMax}
                        placeholder="Max BPM"
                        placeholderTextColor={colors.textMuted}
                        keyboardType="numeric"
                        style={[s.input, { color: colors.text }]}
                      />
                    </View>
                  </View>
                )}
              </View>
            )}
          </Surface>

          <Surface layer="bg1" rounded="xl" border style={s.block}>
            <CText variant="sectionLabel" tone="muted">Notes (optional)</CText>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Why it matters, what ‘done’ means…"
              placeholderTextColor={colors.textMuted}
              style={[s.notes, { color: colors.text, borderColor: colors.strokeSubtle }]}
              multiline
            />
          </Surface>

          {error ? (
            <Surface layer="bg1" rounded="lg" border style={[s.error, { borderColor: colors.error + '55' }]}>
              <Ionicons name="alert-circle-outline" size={18} color={colors.error} />
              <CText variant="caption" tone="error" style={{ flex: 1 }}>{error}</CText>
            </Surface>
          ) : null}

          <TouchableOpacity
            onPress={commit}
            disabled={isPending}
            style={[
              s.primary,
              shadow.md,
              { opacity: isPending ? 0.8 : 1 },
            ]}
          >
            <LinearGradient colors={[colors.primary, colors.primary2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.primaryBg} />
            <Ionicons name="checkmark" size={20} color={colors.white} />
            <CText variant="body" style={{ color: colors.white }}>
              {isPending ? 'Locking in…' : selectedBundle ? `Create ${selectedBundle.tasks.length}-task bundle` : 'Commit mission'}
            </CText>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: spacing[5], paddingTop: spacing[4], gap: spacing[4] },
  hero: { padding: spacing[5], overflow: 'hidden' },
  block: { padding: spacing[5], gap: spacing[2] },
  inputWrap: {
    marginTop: spacing[2],
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: radius.lg,
    borderWidth: 1,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  input: { flex: 1, fontSize: 16, fontWeight: '700' },
  sugg: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  blockHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  modeCard: { marginTop: spacing[3], padding: spacing[3], gap: spacing[1] },
  modeHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  quickStart: {
    minWidth: 162,
    borderRadius: radius.lg,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  quickStartIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bundleCard: {
    minWidth: 230,
    borderRadius: radius.lg,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 10,
  },
  bundleBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  bundlePreview: {
    marginTop: spacing[3],
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing[3],
    gap: spacing[2],
  },
  bundlePreviewRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  sensorChip: {
    minWidth: 126,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: radius.lg,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  inlineGrid: { flexDirection: 'row', gap: 10 },
  inlineCell: { flex: 1 },
  diffGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: spacing[2] },
  diff: {
    width: '48%',
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing[4],
    gap: spacing[2],
  },
  advancedBtn: {
    marginTop: spacing[2],
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  summaryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: spacing[2] },
  summaryPill: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  notes: {
    marginTop: spacing[2],
    borderRadius: radius.lg,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 92,
    fontSize: 15,
    fontWeight: '600',
  },
  error: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: spacing[4] },
  primary: {
    height: 56,
    borderRadius: radius.pill,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  primaryBg: { ...StyleSheet.absoluteFillObject },
  sheetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: spacing[2] },
  scheduleCard: {
    width: '48%',
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing[3],
    gap: spacing[1],
  },
  scheduleHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing[2] },
  sheetChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  done: {
    height: 48,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

