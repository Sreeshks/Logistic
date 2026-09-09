import { apiClient } from './client';
import type { ApiResponse } from '../types/order';
import type { LoginResponseData, AdminUser } from '../types/auth';

export const authApi = {
  login: async (credentials: { email: string; password: string }): Promise<ApiResponse<LoginResponseData>> => {
    const res = await apiClient.post<ApiResponse<LoginResponseData>>('/auth/login', credentials);
    return res.data;
  },

  getMe: async (): Promise<ApiResponse<AdminUser>> => {
    const res = await apiClient.get<ApiResponse<AdminUser>>('/auth/me');
    return res.data;
  },
};
