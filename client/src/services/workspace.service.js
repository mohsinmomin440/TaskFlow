import apiClient from './api';

export const workspaceService = {
  async list() {
    const res = await apiClient.get('/workspaces');
    return res.data.data;
  },
  async create(payload) {
    const res = await apiClient.post('/workspaces', payload);
    return res.data.data;
  },
  async getById(id) {
    const res = await apiClient.get(`/workspaces/${id}`);
    return res.data.data;
  },
  async update(id, payload) {
    const res = await apiClient.patch(`/workspaces/${id}`, payload);
    return res.data.data;
  },
  async remove(id) {
    const res = await apiClient.delete(`/workspaces/${id}`);
    return res.data;
  },
  async listMembers(id) {
    const res = await apiClient.get(`/workspaces/${id}/members`);
    return res.data.data;
  },
  async updateMemberRole(workspaceId, memberId, role) {
    const res = await apiClient.patch(`/workspaces/${workspaceId}/members/${memberId}`, { role });
    return res.data.data;
  },
  async removeMember(workspaceId, memberId) {
    const res = await apiClient.delete(`/workspaces/${workspaceId}/members/${memberId}`);
    return res.data;
  },
  async inviteMember(workspaceId, payload) {
    const res = await apiClient.post(`/workspaces/${workspaceId}/invitations`, payload);
    return res.data.data;
  },
  async listWorkspaceInvitations(workspaceId) {
    const res = await apiClient.get(`/workspaces/${workspaceId}/invitations`);
    return res.data.data;
  },
  async revokeInvitation(workspaceId, invitationId) {
    const res = await apiClient.delete(`/workspaces/${workspaceId}/invitations/${invitationId}`);
    return res.data.data;
  },
  async listMyInvitations() {
    const res = await apiClient.get('/invitations');
    return res.data.data;
  },
  async acceptInvitation(token) {
    const res = await apiClient.post(`/invitations/${token}/accept`);
    return res.data.data;
  },
  async rejectInvitation(token) {
    const res = await apiClient.post(`/invitations/${token}/reject`);
    return res.data.data;
  },
};
