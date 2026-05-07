import { useEffect, useMemo, useRef, useState } from 'react';
import * as Location from 'expo-location';

type Point = { latitude: number; longitude: number };

interface Options {
  enabled: boolean;
  autoPauseSeconds?: number;
}

function haversineMeters(a: Point, b: Point) {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadius = 6371000;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const root = sinLat * sinLat + sinLon * sinLon * Math.cos(lat1) * Math.cos(lat2);
  return 2 * earthRadius * Math.asin(Math.sqrt(root));
}

export function useDistanceTracker({ enabled, autoPauseSeconds = 10 }: Options) {
  const [distanceMeters, setDistanceMeters] = useState(0);
  const [route, setRoute] = useState<Point[]>([]);
  const [isTracking, setIsTracking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);

  const subRef = useRef<Location.LocationSubscription | null>(null);
  const lastPointRef = useRef<Point | null>(null);
  const lastMovementAtRef = useRef<number>(0);

  useEffect(() => {
    if (!enabled) {
      subRef.current?.remove();
      subRef.current = null;
      setIsTracking(false);
      setIsPaused(false);
      return;
    }

    let cancelled = false;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted' || cancelled) {
        setPermissionDenied(true);
        return;
      }

      setPermissionDenied(false);
      setIsTracking(true);
      subRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          timeInterval: 3000,
          distanceInterval: 5,
        },
        (position) => {
          const point = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          };

          const speed = position.coords.speed ?? 0;
          const now = Date.now();
          if (speed > 0.6) {
            lastMovementAtRef.current = now;
            setIsPaused(false);
          } else if (lastMovementAtRef.current && now - lastMovementAtRef.current > autoPauseSeconds * 1000) {
            setIsPaused(true);
          }

          const prev = lastPointRef.current;
          if (prev) {
            const delta = haversineMeters(prev, point);
            if (delta >= 3 && delta <= 200) {
              setDistanceMeters((current) => current + delta);
              setRoute((current) => [...current.slice(-47), point]);
            }
          } else {
            setRoute([point]);
          }
          lastPointRef.current = point;
        }
      );
    })();

    return () => {
      cancelled = true;
      subRef.current?.remove();
      subRef.current = null;
      setIsTracking(false);
    };
  }, [enabled, autoPauseSeconds]);

  const distanceKm = useMemo(() => distanceMeters / 1000, [distanceMeters]);

  return {
    distanceMeters,
    distanceKm,
    route,
    isTracking,
    isPaused,
    permissionDenied,
  };
}