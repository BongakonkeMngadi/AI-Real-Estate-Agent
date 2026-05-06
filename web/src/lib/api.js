const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4020/api';

async function getToken() {
  const mod = await import('./firebase.js');
  if (!mod.auth?.currentUser) return '';
  return mod.auth.currentUser.getIdToken();
}

async function apiFetch(path, options = {}) {
  const token = await getToken();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.ok === false) {
    throw new Error(data.error || `Request failed: ${response.status}`);
  }
  return data;
}

export const api = {
  health: () => apiFetch('/health'),
  overview: () => apiFetch('/dashboard/overview'),
  getLead: (id) => apiFetch(`/dashboard/leads/${id}`),
  slots: () => apiFetch('/dashboard/slots'),
  simulateMessage: (payload) => apiFetch('/agent/simulate', { method: 'POST', body: JSON.stringify(payload) }),
  bookViewing: (payload) => apiFetch('/dashboard/bookings', { method: 'POST', body: JSON.stringify(payload) }),
  sendReminder: (id) => apiFetch(`/dashboard/bookings/${id}/reminder`, { method: 'POST', body: JSON.stringify({}) }),
  markNoShow: (id) => apiFetch(`/dashboard/bookings/${id}/no-show`, { method: 'POST', body: JSON.stringify({}) }),
  followUp: (id) => apiFetch(`/dashboard/bookings/${id}/follow-up`, { method: 'POST', body: JSON.stringify({}) }),
  calculateBond: (payload) => apiFetch('/dashboard/bond', { method: 'POST', body: JSON.stringify(payload) }),
  upsertProperty: (payload) => apiFetch('/dashboard/properties', { method: 'POST', body: JSON.stringify(payload) }),
};

export { API_BASE_URL };
