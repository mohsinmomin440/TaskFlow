import apiClient from './api';

export const dashboardService = {
  async getSummary() {
    const res = await apiClient.get('/dashboard/summary');
    return res.data.data;
  },
  async getActivity(limit = 20) {
    const res = await apiClient.get('/dashboard/activity', { params: { limit } });
    return res.data.data;
  },
};
