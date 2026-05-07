import { useQuery } from '@tanstack/react-query';
import { subscriptionsApi } from '@/features/tasks/api';
import type { SubscriptionStatus } from '@/features/tasks/types';

export const useSubscriptionStatus = () =>
  useQuery({
    queryKey: ['subscription'],
    queryFn: async () => (await subscriptionsApi.status()).data as SubscriptionStatus,
    staleTime: 1000 * 60 * 5,
  });