import api from './client.js';

export async function getCaseStats() {
  const { data } = await api.get('/cases/stats');
  return data;
}

export async function listCases(params) {
  const { data } = await api.get('/cases', { params });
  return data;
}

export async function getCase(id) {
  const { data } = await api.get(`/cases/${id}`);
  return data;
}

export async function updateCase(id, payload) {
  const { data } = await api.patch(`/cases/${id}`, payload);
  return data;
}

export async function assignCase(id, payload) {
  const { data } = await api.patch(`/cases/${id}/assign`, payload);
  return data;
}

export async function addCaseMilestone(id, payload) {
  const { data } = await api.post(`/cases/${id}/milestones`, payload);
  return data;
}

export async function updateCaseMilestone(id, mid, payload) {
  const { data } = await api.patch(`/cases/${id}/milestones/${mid}`, payload);
  return data;
}

export async function addCaseNote(id, payload) {
  const { data } = await api.post(`/cases/${id}/notes`, payload);
  return data;
}
