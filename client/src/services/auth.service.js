import apiClient from './api';

export const authService = {
  async register(payload) {
    const res = await apiClient.post('/auth/register', payload);
    return res.data.data;
  },
  async login(payload) {
    const res = await apiClient.post('/auth/login', payload);
    return res.data.data;
  },
  async refresh() {
    const res = await apiClient.post('/auth/refresh', {});
    return res.data.data;
  },
  async logout() {
    const res = await apiClient.post('/auth/logout', {});
    return res.data;
  },
  async me() {
    const res = await apiClient.get('/auth/me');
    return res.data.data;
  },
  async forgotPassword(payload) {
    const res = await apiClient.post('/auth/forgot-password', payload);
    return res.data;
  },
  async resetPassword(payload) {
    const res = await apiClient.post('/auth/reset-password', payload);
    return res.data;
  },
  async verifyEmail(payload) {
    const res = await apiClient.post('/auth/verify-email', payload);
    return res.data.data;
  },
  async resendVerification() {
    const res = await apiClient.post('/auth/resend-verification');
    return res.data;
  },
  async listSessions() {
    const res = await apiClient.get('/auth/sessions');
    return res.data.data;
  },
  async revokeSession(sessionId) {
    const res = await apiClient.delete(`/auth/sessions/${sessionId}`);
    return res.data;
  },
  async revokeAllSessions() {
    const res = await apiClient.post('/auth/sessions/revoke-all');
    return res.data;
  },
  async updateProfile(payload) {
    const res = await apiClient.patch('/users/me', payload);
    return res.data.data;
  },
  async changePassword(payload) {
    const res = await apiClient.patch('/users/me/password', payload);
    return res.data;
  },
};
