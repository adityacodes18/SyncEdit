import { apiClient, setAccessToken } from './client';
import type { PublicUser } from '../types';

interface AuthResponse {
  data: { user: PublicUser; accessToken: string };
}

export const authApi = {
  async signup(input: { name: string; email: string; password: string }) {
    const { data } = await apiClient.post<AuthResponse>('/auth/signup', input);
    setAccessToken(data.data.accessToken);
    return data.data.user;
  },

  async login(input: { email: string; password: string }) {
    const { data } = await apiClient.post<AuthResponse>('/auth/login', input);
    setAccessToken(data.data.accessToken);
    return data.data.user;
  },

  async logout() {
    await apiClient.post('/auth/logout');
    setAccessToken(null);
  },

  async refresh() {
    const { data } = await apiClient.post<AuthResponse>('/auth/refresh');
    setAccessToken(data.data.accessToken);
    return data.data.user;
  },

  async me() {
    const { data } = await apiClient.get<{ data: { user: PublicUser } }>('/auth/me');
    return data.data.user;
  },
};
