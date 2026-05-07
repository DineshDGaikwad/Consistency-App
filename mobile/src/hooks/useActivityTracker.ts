import { useEffect, useRef, useState } from 'react';
import { Accelerometer } from 'expo-sensors';

interface Options {
  enabled: boolean;
  threshold?: number;
  autoPauseSeconds?: number;
}

export function useActivityTracker({ enabled, threshold = 0.18, autoPauseSeconds = 8 }: Options) {
  const [activeSeconds, setActiveSeconds] = useState(0);
  const [isMoving, setIsMoving] = useState(false);
  const [isTracking, setIsTracking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const movingRef = useRef(false);
  const lastMotionAtRef = useRef<number>(0);
  const sampleSubRef = useRef<{ remove: () => void } | null>(null);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!enabled) {
      sampleSubRef.current?.remove();
      sampleSubRef.current = null;
      if (tickRef.current) clearInterval(tickRef.current);
      tickRef.current = null;
      setIsTracking(false);
      setIsMoving(false);
      setIsPaused(false);
      return;
    }

    let cancelled = false;

    (async () => {
      const available = await Accelerometer.isAvailableAsync();
      if (!available || cancelled) return;

      Accelerometer.setUpdateInterval(350);
      setIsTracking(true);

      sampleSubRef.current = Accelerometer.addListener(({ x, y, z }) => {
        const mag = Math.sqrt(x * x + y * y + z * z);
        const delta = Math.abs(mag - 1);
        const now = Date.now();
        if (delta >= threshold) {
          lastMotionAtRef.current = now;
          movingRef.current = true;
          setIsMoving(true);
          setIsPaused(false);
          return;
        }

        if (lastMotionAtRef.current && now - lastMotionAtRef.current > autoPauseSeconds * 1000) {
          movingRef.current = false;
          setIsMoving(false);
          setIsPaused(true);
        }
      });

      tickRef.current = setInterval(() => {
        if (movingRef.current) {
          setActiveSeconds((prev) => prev + 1);
        }
      }, 1000);
    })();

    return () => {
      cancelled = true;
      sampleSubRef.current?.remove();
      sampleSubRef.current = null;
      if (tickRef.current) clearInterval(tickRef.current);
      tickRef.current = null;
      setIsTracking(false);
    };
  }, [enabled, threshold, autoPauseSeconds]);

  return {
    activeSeconds,
    activeMinutes: Math.floor(activeSeconds / 60),
    isMoving,
    isPaused,
    isTracking,
  };
}