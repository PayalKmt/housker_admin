import api from './client.js';

export async function listTeamMembers(params) {
  const { data } = await api.get('/team', { params });
  return data;
}

export async function getTeamMember(id) {
  const { data } = await api.get(`/team/${id}`);
  return data;
}

export async function createTeamMember(payload) {
  const { data } = await api.post('/team', payload);
  return data;
}

export async function updateTeamMember(id, payload) {
  const { data } = await api.patch(`/team/${id}`, payload);
  return data;
}

export async function deactivateTeamMember(id) {
  const { data } = await api.patch(`/team/${id}/deactivate`);
  return data;
}

export async function reactivateTeamMember(id) {
  const { data } = await api.patch(`/team/${id}/reactivate`);
  return data;
}

export async function deleteTeamMember(id) {
  const { data } = await api.delete(`/team/${id}`);
  return data;
}
