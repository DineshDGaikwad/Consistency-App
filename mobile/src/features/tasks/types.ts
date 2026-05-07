export type SensorType = 'steps' | 'timer' | 'reps' | 'water' | 'active' | 'distance' | 'heart_rate' | 'none';
export type ScheduleType = 'one_time' | 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface SensorConfig {
  targetUnit?: 'steps' | 'minutes' | 'reps' | 'glasses' | 'km' | 'mi' | 'bpm_zone' | 'activity_minutes';
  groupId?: number;
  challengeId?: number;
  challengeTitle?: string;
  earlyWindowHour?: number;
  morningTemplateTitle?: string;
  streakProtectThreshold?: number;
  routeTraceEnabled?: boolean;
  autoPauseSeconds?: number;
  minActiveMagnitude?: number;
  heartRateZone?: { min: number; max: number };
}

export interface Task {
  id: number;
  user_id?: number;
  title: string;
  description?: string;
  difficulty: number;
  estimated_minutes?: number;
  schedule_type: ScheduleType;
  is_active: boolean;
  created_at: string;
  // Smart tracking fields
  target?: number;        // e.g. 10000 steps, 8 glasses, 30 mins
  sensor_type?: SensorType;
  sensor_config?: SensorConfig;
  current_progress?: number; // live value injected client-side
}

export interface TaskCreate {
  title: string;
  description?: string;
  difficulty: number;
  estimated_minutes?: number;
  schedule_type: ScheduleType;
  target?: number;
  sensor_type?: SensorType;
  sensor_config?: SensorConfig;
}

export interface TaskUpdate {
  title?: string;
  description?: string;
  difficulty?: number;
  estimated_minutes?: number;
  schedule_type?: ScheduleType;
  target?: number;
  sensor_type?: SensorType;
  sensor_config?: SensorConfig;
}

export interface AIInsight {
  type: 'suggestion' | 'warning' | 'achievement';
  message: string;
  priority: number;
}

export interface Dashboard {
  tasks: Task[];
  streak: number;
  longest_streak: number;
  xp: number;
  level: number;
  coins: number;
  consistency_index: number;
  total_completions: number;
  insights: AIInsight[];
  suggestions: string[];
}

export interface CompleteTaskResult {
  status: string;
  xp_gained: number;
  new_streak: number;
  new_xp: number;
  new_level: number;
  consistency_index: number;
  level_up: boolean;
}

export interface PaginatedTasks {
  items: Task[];
  total: number;
  page: number;
  page_size: number;
  has_next: boolean;
}

export interface SubscriptionStatus {
  plan: 'free' | 'pro' | 'elite';
  plan_display_name: string;
  status: string;
  expires_at?: string | null;
  streak_freeze_count: number;
  allowed_schedules: ScheduleType[];
  feature_flags: string[];
  task_creation_mode: string;
  is_paid: boolean;
  is_active: boolean;
}
