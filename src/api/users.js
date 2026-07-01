import api from './client.js';

export async function getUserStats() {
  const { data } = await api.get('/users/stats');
  return data;
}

export async function listUsers(params) {
  const { data } = await api.get('/users', { params });
  return data;
}

export async function getUser(id) {
  const { data } = await api.get(`/users/${id}`);
  return data;
}

export async function createUser(payload) {
  const { data } = await api.post('/users', payload);
  return data;
}

export async function updateUser(id, payload) {
  const { data } = await api.patch(`/users/${id}`, payload);
  return data;
}

export async function updateUserKyc(id, kycStatus) {
  const { data } = await api.patch(`/users/${id}/kyc`, { kycStatus });
  return data;
}

export async function blockUser(id) {
  const { data } = await api.patch(`/users/${id}/block`);
  return data;
}

export async function unblockUser(id) {
  const { data } = await api.patch(`/users/${id}/unblock`);
  return data;
}

export async function addUserNote(id, body) {
  const { data } = await api.post(`/users/${id}/notes`, { body });
  return data;
}
