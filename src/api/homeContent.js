import api from './client.js';

export async function getHomeContent() {
  const { data } = await api.get('/home-content');
  return data;
}

export async function uploadHomeVideo(formData) {
  const { data } = await api.post('/home-content/video', formData);
  return data;
}
