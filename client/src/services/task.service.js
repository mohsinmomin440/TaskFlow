import apiClient from './api';

export const taskService = {
  async list(params = {}) {
    const res = await apiClient.get('/tasks', { params });
    return { items: res.data.data, meta: res.data.meta };
  },
  async create(payload) {
    const res = await apiClient.post('/tasks', payload);
    return res.data.data;
  },
  async getById(id) {
    const res = await apiClient.get(`/tasks/${id}`);
    return res.data.data;
  },
  async update(id, payload) {
    const res = await apiClient.patch(`/tasks/${id}`, payload);
    return res.data.data;
  },
  async updateStatus(id, payload) {
    const res = await apiClient.patch(`/tasks/${id}/status`, payload);
    return res.data.data;
  },
  async duplicate(id) {
    const res = await apiClient.post(`/tasks/${id}/duplicate`);
    return res.data.data;
  },
  async bulk(payload) {
    const res = await apiClient.patch('/tasks/bulk', payload);
    return res.data.data;
  },
  async remove(id) {
    const res = await apiClient.delete(`/tasks/${id}`);
    return res.data;
  },
  async addSubtask(taskId, payload) {
    const res = await apiClient.post(`/tasks/${taskId}/subtasks`, payload);
    return res.data.data;
  },
  async updateSubtask(taskId, subtaskId, payload) {
    const res = await apiClient.patch(`/tasks/${taskId}/subtasks/${subtaskId}`, payload);
    return res.data.data;
  },
  async removeSubtask(taskId, subtaskId) {
    const res = await apiClient.delete(`/tasks/${taskId}/subtasks/${subtaskId}`);
    return res.data.data;
  },
  async listComments(taskId) {
    const res = await apiClient.get(`/tasks/${taskId}/comments`);
    return res.data.data;
  },
  async addComment(taskId, payload) {
    const res = await apiClient.post(`/tasks/${taskId}/comments`, payload);
    return res.data.data;
  },
};
