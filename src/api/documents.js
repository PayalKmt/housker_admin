import api from './client.js';

export async function listDocuments(params) {
  const { data } = await api.get('/documents', { params });
  return data;
}

export async function getDocumentUrl(id) {
  const { data } = await api.get(`/documents/${id}/url`);
  return data;
}

export async function uploadDocument(formData) {
  const { data } = await api.post('/documents/upload', formData);
  return data;
}

export async function updateDocument(id, payload) {
  const { data } = await api.patch(`/documents/${id}`, payload);
  return data;
}

export async function deleteDocument(id) {
  await api.delete(`/documents/${id}`);
}
