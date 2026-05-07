import { api } from '@/services/api';

// Auth endpoints use the shared axios instance (JWT interceptor, unified timeout)
export const authApi = {
  register: (email: string, password: string, name: string) =>
    api.post('/auth/register', { email, password, name }),

  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
};
