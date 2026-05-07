import AsyncStorage from '@react-native-async-storage/async-storage';

export const STEP_STORAGE_KEY = 'motion_steps_v3';

export interface StoredSteps {
  date: string;
  count: number;
  updated_at: string;
}

export function todayStr() {
  return new Date().toISOString().split('T')[0];
}

export function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export async function readStoredSteps(): Promise<StoredSteps | null> {
  try {
    const raw = await AsyncStorage.getItem(STEP_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StoredSteps;
  } catch {
    return null;
  }
}

export async function getStoredStepsForToday(): Promise<number> {
  const stored = await readStoredSteps();
  return stored?.date === todayStr() ? stored.count : 0;
}

export async function persistSteps(count: number) {
  try {
    await AsyncStorage.setItem(
      STEP_STORAGE_KEY,
      JSON.stringify({ date: todayStr(), count, updated_at: new Date().toISOString() })
    );
  } catch {
    // no-op
  }
}