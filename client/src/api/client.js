const BASE = import.meta.env.VITE_API_URL ?? '';

export const assetUrl = (path) => `${BASE}${path}`;

async function request(path, options) {
  const response = await fetch(`${BASE}/api${path}`, options);
  const body = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.error ?? `Request failed (${response.status}).`);
  return body;
}

export function uploadModel(file) {
  const form = new FormData();
  form.append('model', file);
  return request('/models', { method: 'POST', body: form });
}

export const fetchSettings = () => request('/settings');

export const saveSettings = (settings) =>
  request('/settings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
  });

export const updateSettings = (id, changes) =>
  request(`/settings/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(changes),
  });

export const deleteSettings = (id) => request(`/settings/${id}`, { method: 'DELETE' });
