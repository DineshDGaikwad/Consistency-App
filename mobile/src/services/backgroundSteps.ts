import Constants from 'expo-constants';
import { Pedometer } from 'expo-sensors';
import { persistSteps, startOfToday } from '@/services/sensorStorage';

export const BACKGROUND_STEPS_TASK = 'CONSISTENCY_BACKGROUND_STEPS';

const isNativeBuild = Constants.executionEnvironment !== 'storeClient' &&
  Constants.executionEnvironment !== 'standalone';

if (isNativeBuild) {
  const TaskManager = require('expo-task-manager');
  const BackgroundFetch = require('expo-background-fetch');

  TaskManager.defineTask(BACKGROUND_STEPS_TASK, async () => {
    try {
      const available = await Pedometer.isAvailableAsync();
      if (!available) return BackgroundFetch.BackgroundFetchResult.NoData;
      const result = await Pedometer.getStepCountAsync(startOfToday(), new Date());
      await persistSteps(result.steps);
      return BackgroundFetch.BackgroundFetchResult.NewData;
    } catch {
      return BackgroundFetch.BackgroundFetchResult.Failed;
    }
  });
}

export async function registerBackgroundSteps() {
  if (!isNativeBuild) return;

  const BackgroundFetch = require('expo-background-fetch');
  const TaskManager = require('expo-task-manager');
  const status = await BackgroundFetch.getStatusAsync();
  if (
    status === BackgroundFetch.BackgroundFetchStatus.Restricted ||
    status === BackgroundFetch.BackgroundFetchStatus.Denied
  ) return;

  const isRegistered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_STEPS_TASK);
  if (!isRegistered) {
    await BackgroundFetch.registerTaskAsync(BACKGROUND_STEPS_TASK, {
      minimumInterval: 15 * 60,
      stopOnTerminate: false,
      startOnBoot: true,
    });
  }
}