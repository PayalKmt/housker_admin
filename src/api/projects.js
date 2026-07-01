import api from './client.js';

export async function listProjects(params) {
  const { data } = await api.get('/projects', { params });
  return data;
}

export async function getProject(id) {
  const { data } = await api.get(`/projects/${id}`);
  return data;
}

export async function createProject(payload) {
  const { data } = await api.post('/projects', payload);
  return data;
}

export async function updateProject(id, payload) {
  const { data } = await api.patch(`/projects/${id}`, payload);
  return data;
}

export async function toggleProjectActive(id) {
  const { data } = await api.patch(`/projects/${id}/toggle-active`);
  return data;
}

export async function toggleProjectFeatured(id) {
  const { data } = await api.patch(`/projects/${id}/toggle-featured`);
  return data;
}
