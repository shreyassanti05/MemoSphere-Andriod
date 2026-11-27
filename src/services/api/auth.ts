import { apiClient } from './client';
import { AuthResponse, AuthResponseSchema } from '../../types/contracts';

export const authApi = {
  async login(email: string, password: string): Promise<AuthResponse> {
    const { data } = await apiClient.post('/auth/login', { email, password });
    return AuthResponseSchema.parse(data);
  },

  async register(email: string, password: string, fullName?: string): Promise<AuthResponse> {
    const { data } = await apiClient.post('/auth/register', {
      email,
      password,
      full_name: fullName,
    });
    return AuthResponseSchema.parse(data);
  },

  async logout(): Promise<void> {
    await apiClient.post('/auth/logout');
  },
};
