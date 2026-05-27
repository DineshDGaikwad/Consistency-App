import type { Task, TaskCreate } from './types';

export interface RoutineBundle {
  id: string;
  label: string;
  subtitle: string;
  icon: string;
  accent: string;
  goals: string[];   // which goal keys this bundle is relevant for
  tasks: TaskCreate[];
}

export const ROUTINE_BUNDLES: RoutineBundle[] = [
  {
    id: 'morning-reset',
    label: 'Morning Reset',
    subtitle: 'Movement, hydration, and one clean focus block before noise wins.',
    icon: 'sunny-outline',
    accent: '#52B6FF',
    goals: ['fitness', 'productivity', 'mindfulness', 'other'],
    tasks: [
      {
        title: 'Morning walk reset',
        description: 'Get outside before notifications and friction build up.',
        difficulty: 2,
        estimated_minutes: 20,
        schedule_type: 'daily',
        sensor_type: 'steps',
        target: 4000,
      },
      {
        title: 'Hydrate early',
        description: 'Start the day with a visible hydration win.',
        difficulty: 1,
        estimated_minutes: 5,
        schedule_type: 'daily',
        sensor_type: 'water',
        target: 2,
      },
      {
        title: 'Phone-free first focus block',
        description: 'One protected block before reactive work starts.',
        difficulty: 3,
        estimated_minutes: 30,
        schedule_type: 'daily',
        sensor_type: 'timer',
        target: 30,
      },
    ],
  },
  {
    id: 'deep-work-stack',
    label: 'Deep Work Stack',
    subtitle: 'Built for makers, founders, and exam weeks that need deliberate output.',
    icon: 'flash-outline',
    accent: '#7C5CFF',
    goals: ['productivity', 'learning', 'other'],
    tasks: [
      {
        title: 'Primary focus sprint',
        description: 'Protect one meaningful block for real output.',
        difficulty: 4,
        estimated_minutes: 50,
        schedule_type: 'daily',
        sensor_type: 'timer',
        target: 50,
      },
      {
        title: 'Notes review and next-step capture',
        description: 'End with clarity so momentum survives the day.',
        difficulty: 2,
        estimated_minutes: 15,
        schedule_type: 'daily',
        sensor_type: 'none',
      },
    ],
  },
  {
    id: 'home-reset',
    label: 'Home Reset',
    subtitle: 'Keep the physical environment from becoming background stress.',
    icon: 'home-outline',
    accent: '#2EE59D',
    goals: ['productivity', 'mindfulness', 'other'],
    tasks: [
      {
        title: '10 minute kitchen reset',
        description: 'Return surfaces to a clean starting point.',
        difficulty: 2,
        estimated_minutes: 10,
        schedule_type: 'daily',
        sensor_type: 'timer',
        target: 10,
      },
      {
        title: 'Laundry or room reset',
        description: 'One visible chore that lowers tomorrow friction.',
        difficulty: 2,
        estimated_minutes: 15,
        schedule_type: 'weekly',
        sensor_type: 'timer',
        target: 15,
      },
    ],
  },
  {
    id: 'weekly-reset',
    label: 'Weekly Reset',
    subtitle: 'Review, plan, and clean up so the next week starts on offense.',
    icon: 'calendar-outline',
    accent: '#FFC14D',
    goals: ['productivity', 'learning', 'fitness', 'diet', 'mindfulness', 'other'],
    tasks: [
      {
        title: 'Weekly scorecard review',
        description: 'Review wins, misses, and one thing to change next week.',
        difficulty: 3,
        estimated_minutes: 25,
        schedule_type: 'weekly',
        sensor_type: 'none',
      },
      {
        title: 'Plan the next 3 mission anchors',
        description: 'Pick the non-negotiables for the coming week.',
        difficulty: 2,
        estimated_minutes: 15,
        schedule_type: 'weekly',
        sensor_type: 'none',
      },
    ],
  },
  {
    id: 'comeback-reset',
    label: 'Comeback Reset',
    subtitle: 'A low-friction restart bundle for days when momentum slipped.',
    icon: 'refresh-outline',
    accent: '#FF5C9A',
    goals: ['fitness', 'productivity', 'learning', 'mindfulness', 'diet', 'other'],
    tasks: [
      {
        title: '5 minute reset walk',
        description: 'Move first. Thought follows action.',
        difficulty: 1,
        estimated_minutes: 10,
        schedule_type: 'one_time',
        sensor_type: 'steps',
        target: 1500,
      },
      {
        title: 'Clear one small area',
        description: 'Make the room look slightly more in control.',
        difficulty: 1,
        estimated_minutes: 8,
        schedule_type: 'one_time',
        sensor_type: 'timer',
        target: 8,
      },
      {
        title: 'Write tomorrow\'s first move',
        description: 'Finish the reset by defining the easiest next action.',
        difficulty: 1,
        estimated_minutes: 5,
        schedule_type: 'one_time',
        sensor_type: 'none',
      },
    ],
  },
];

export function getRoutineBundle(bundleId?: string | null) {
  return ROUTINE_BUNDLES.find((bundle) => bundle.id === bundleId) ?? null;
}

// Returns bundles relevant to the user's selected goals.
// Falls back to all bundles if no goals set.
export function getBundlesForGoals(goals: string[]): RoutineBundle[] {
  if (!goals || goals.length === 0) return ROUTINE_BUNDLES;
  const filtered = ROUTINE_BUNDLES.filter((b) =>
    b.goals.some((g) => goals.includes(g))
  );
  return filtered.length > 0 ? filtered : ROUTINE_BUNDLES;
}

export function deriveProfileIdentity(tasks: Task[] = [], consistencyIndex = 0, streak = 0) {
  const counts = tasks.reduce<Record<string, number>>((acc, task) => {
    const key = task.sensor_type && task.sensor_type !== 'none' ? task.sensor_type : 'manual';
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});
  const topSensor = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'manual';

  if (topSensor === 'timer' && consistencyIndex >= 65) {
    return {
      label: 'Deep Builder',
      description: 'You build momentum through protected sessions and deliberate blocks.',
      recommendedBundleId: 'deep-work-stack',
    };
  }
  if ((topSensor === 'steps' || topSensor === 'distance' || topSensor === 'active') && streak >= 5) {
    return {
      label: 'Momentum Runner',
      description: 'You stay alive by moving first and letting action set the tone.',
      recommendedBundleId: 'morning-reset',
    };
  }
  if (tasks.some((task) => /clean|kitchen|laundry|reset/i.test(task.title))) {
    return {
      label: 'Reset Architect',
      description: 'You restore control by making your environment clean and usable.',
      recommendedBundleId: 'home-reset',
    };
  }
  if (consistencyIndex < 45) {
    return {
      label: 'Comeback Operator',
      description: 'You do best when the system lowers the bar and helps you restart quickly.',
      recommendedBundleId: 'comeback-reset',
    };
  }

  return {
    label: 'Steady Operator',
    description: 'You win through repeatable structure more than spikes of intensity.',
    recommendedBundleId: 'weekly-reset',
  };
}