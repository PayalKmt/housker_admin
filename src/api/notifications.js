import api from './client.js';

export async function listNotifications(params) {
  const { data } = await api.get('/notifications', { params });
  return data;
}

export async function getUnreadCount() {
  const { data } = await api.get('/notifications/unread-count');
  return data;
}

export async function markNotificationRead(id) {
  const { data } = await api.patch(`/notifications/${id}/read`);
  return data;
}

export async function markAllRead() {
  const { data } = await api.post('/notifications/read-all');
  return data;
}

export async function broadcastNotification(payload) {
  const { data } = await api.post('/notifications/broadcast', payload);
  return data;
}
