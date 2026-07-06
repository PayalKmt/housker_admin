import api from './client.js';

export async function listServices(params) {
  const { data } = await api.get('/services', { params });
  return data;
}

export async function getService(id) {
  const { data } = await api.get(`/services/${id}`);
  return data;
}

export async function createService(payload) {
  const { data } = await api.post('/services', payload);
  return data;
}

export async function updateService(id, payload) {
  const { data } = await api.patch(`/services/${id}`, payload);
  return data;
}

export async function toggleService(id) {
  const { data } = await api.patch(`/services/${id}/toggle`);
  return data;
}

export async function uploadServiceImage(id, target, file) {
  const fd = new FormData();
  fd.append('file', file);
  fd.append('target', target);
  const { data } = await api.post(`/services/${id}/upload`, fd);
  return data;
}
