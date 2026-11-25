import apiClient from './api';

export const calendarService = {
  async getEvents(params = {}) {
    const res = await apiClient.get('/calendar/events', { params });
    return res.data.data;
  },
};

export const notificationService = {
  async list(params = {}) {
    const res = await apiClient.get('/notifications', { params });
    return { items: res.data.data, meta: res.data.meta };
  },
  async markRead(id) {
    const res = await apiClient.patch(`/notifications/${id}/read`);
    return res.data.data;
  },
  async markAllRead() {
    const res = await apiClient.patch('/notifications/read-all');
    return res.data.data;
  },
};

export const analyticsService = {
  async getOverview(params = {}) {
    const res = await apiClient.get('/analytics/overview', { params });
    return res.data.data;
  },
  async getProductivity(params = {}) {
    const res = await apiClient.get('/analytics/productivity', { params });
    return res.data.data;
  },
  async getProjects(params = {}) {
    const res = await apiClient.get('/analytics/projects', { params });
    return res.data.data;
  },
  async getWorkload(params = {}) {
    const res = await apiClient.get('/analytics/workload', { params });
    return res.data.data;
  },
  async exportCsv(params = {}) {
    const res = await apiClient.get('/analytics/export', {
      params,
      responseType: 'blob',
    });
    return res.data;
  },
};

export const attachmentService = {
  async upload(taskId, file) {
    const formData = new FormData();
    formData.append('taskId', taskId);
    formData.append('file', file);
    const res = await apiClient.post('/attachments', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  },
  async download(id) {
    const res = await apiClient.get(`/attachments/${id}`, { responseType: 'blob' });
    return res.data;
  },
  async remove(id) {
    const res = await apiClient.delete(`/attachments/${id}`);
    return res.data;
  },
};
