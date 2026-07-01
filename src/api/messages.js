import api from './client.js';

export async function listMessages(params) {
  const { data } = await api.get('/messages', { params });
  return data;
}

export async function sendMessage(payload) {
  const { data } = await api.post('/messages', payload);
  return data;
}

export async function markMessageRead(id) {
  const { data } = await api.patch(`/messages/${id}/read`);
  return data;
}
