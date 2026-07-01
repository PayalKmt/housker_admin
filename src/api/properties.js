import api from './client.js';

export async function listProperties(params) {
  const { data } = await api.get('/properties', { params });
  return data;
}

export async function getProperty(id) {
  const { data } = await api.get(`/properties/${id}`);
  return data;
}

export async function createProperty(payload) {
  const { data } = await api.post('/properties', payload);
  return data;
}

export async function updateProperty(id, payload) {
  const { data } = await api.patch(`/properties/${id}`, payload);
  return data;
}
