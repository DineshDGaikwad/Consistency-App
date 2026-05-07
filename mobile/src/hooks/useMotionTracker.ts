/**
 * useMotionTracker
 * ─────────────────────────────────────────────────────────────────────────────
 * Real-time step counter using the hardware Pedometer sensor via expo-sensors.
 * Strategy:
 *   1. On mount, read steps since start of day via Pedometer.getStepCountAsync
 *   2. Subscribe to watchStepCount for live delta updates
 *   3. Persist + auto-reset at midnight via AsyncStorage
 *
 * Uses hardware step counter on both iOS and Android — far more accurate and
 * battery-efficient than accelerometer peak detection.
 */
import { useEffect, useRef, useState, useCallback } from 'react';
import { Pedometer } from 'expo-sensors';
import { getStoredStepsForToday, persistSteps, startOfToday } from '@/services/sensorStorage';

export function useMotionTracker(enabled: boolean) {
  const [steps, setSteps]         = useState(0);
  const [isTracking, setTracking] = useState(false);
  const [isAvailable, setAvailable] = useState<boolean | null>(null);

  const baseStepsRef    = useRef(0);   // steps since start of day at mount time
  const stepsRef        = useRef(0);   // live total
  const subscriptionRef = useRef<{ remove: () => void } | null>(null);

  // ── Persist helper ──────────────────────────────────────────────────────────
  const persist = useCallback((count: number) => {
    persistSteps(count).catch(() => {});
  }, []);

  // ── Main effect — start/stop Pedometer ──────────────────────────────────────
  useEffect(() => {
    if (!enabled) {
      subscriptionRef.current?.remove();
      subscriptionRef.current = null;
      setTracking(false);
      return;
    }

    let cancelled = false;

    (async () => {
      const available = await Pedometer.isAvailableAsync();
      setAvailable(available);

      if (!available || cancelled) return;

      // Load persisted count for today (in case app was backgrounded)
      const storedCount = await getStoredStepsForToday();
      if (storedCount > 0) {
        stepsRef.current = storedCount;
        setSteps(storedCount);
      }

      // Get steps since start of today from the hardware pedometer
      try {
        const result = await Pedometer.getStepCountAsync(startOfToday(), new Date());
        if (!cancelled) {
          baseStepsRef.current = result.steps;
          stepsRef.current = result.steps;
          setSteps(result.steps);
          persist(result.steps);
        }
      } catch {
        // getStepCountAsync is not available on all devices; watchStepCount still works
      }

      if (cancelled) return;

      // Subscribe to live delta updates
      subscriptionRef.current = Pedometer.watchStepCount((result) => {
        if (cancelled) return;
        const total = baseStepsRef.current + result.steps;
        stepsRef.current = total;
        setSteps(total);
        persist(total);
      });

      setTracking(true);
    })();

    return () => {
      cancelled = true;
      subscriptionRef.current?.remove();
      subscriptionRef.current = null;
      setTracking(false);
    };
  }, [enabled, persist]);

  const reset = useCallback(() => {
    stepsRef.current = 0;
    baseStepsRef.current = 0;
    setSteps(0);
    persist(0);
  }, [persist]);

  return { steps, isTracking, isAvailable, reset };
}
