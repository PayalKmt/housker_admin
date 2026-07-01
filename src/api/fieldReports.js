import api from './client.js';

export async function listFieldReports(params) {
  const { data } = await api.get('/field-reports', { params });
  return data;
}

export async function getFieldReport(id) {
  const { data } = await api.get(`/field-reports/${id}`);
  return data;
}

export async function createFieldReport(payload) {
  const { data } = await api.post('/field-reports', payload);
  return data;
}

export async function updateFieldReport(id, payload) {
  const { data } = await api.patch(`/field-reports/${id}`, payload);
  return data;
}

export async function submitReportForReview(id) {
  const { data } = await api.patch(`/field-reports/${id}/review`);
  return data;
}

export async function approveFieldReport(id) {
  const { data } = await api.patch(`/field-reports/${id}/approve`);
  return data;
}

export async function rejectFieldReport(id) {
  const { data } = await api.patch(`/field-reports/${id}/reject`);
  return data;
}

export async function publishFieldReport(id) {
  const { data } = await api.patch(`/field-reports/${id}/publish`);
  return data;
}
