import api from './client.js';

export async function listEnquiries(params) {
  const { data } = await api.get('/enquiries', { params });
  return data;
}

export async function getEnquiryStats() {
  const { data } = await api.get('/enquiries/stats');
  return data;
}

export async function getEnquiry(id) {
  const { data } = await api.get(`/enquiries/${id}`);
  return data;
}

export async function createEnquiry(payload) {
  const { data } = await api.post('/enquiries', payload);
  return data;
}

export async function updateEnquiry(id, payload) {
  const { data } = await api.patch(`/enquiries/${id}`, payload);
  return data;
}

export async function assignEnquiry(id, assignedTo) {
  const { data } = await api.patch(`/enquiries/${id}/assign`, { assignedTo });
  return data;
}

export async function addEnquiryNote(id, payload) {
  const { data } = await api.post(`/enquiries/${id}/notes`, payload);
  return data;
}

export async function convertEnquiry(id, payload) {
  const { data } = await api.patch(`/enquiries/${id}/convert`, payload);
  return data;
}
