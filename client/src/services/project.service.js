import apiClient from './api';

export const projectService = {
  async list(params = {}) {
    const res = await apiClient.get('/projects', { params });
    return { items: res.data.data, meta: res.data.meta };
  },
  async create(payload) {
    const res = await apiClient.post('/projects', payload);
    return res.data.data;
  },
  async getById(id) {
    const res = await apiClient.get(`/projects/${id}`);
    return res.data.data;
  },
  async update(id, payload) {
    const res = await apiClient.patch(`/projects/${id}`, payload);
    return res.data.data;
  },
  async remove(id) {
    const res = await apiClient.delete(`/projects/${id}`);
    return res.data;
  },
};
