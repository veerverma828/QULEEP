const BASE = import.meta.env.VITE_API_URL ?? '';

export const assetUrl = (path) => `${BASE}${path}`;

async function request(path, options) {
  const response = await fetch(`${BASE}/api${path}`, options);
  const body = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.error ?? `Request failed (${response.status}).`);
  return body;
}

/** Uploads with XMLHttpRequest because fetch cannot report upload progress. */
export function uploadModel(file, onProgress) {
  const form = new FormData();
  form.append('model', file);
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${BASE}/api/models`);
    xhr.responseType = 'json';
    xhr.upload.onprogress = (event) => event.lengthComputable && onProgress?.(Math.round((event.loaded / event.total) * 100));
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve(xhr.response)
        : reject(new Error(xhr.response?.error ?? `Request failed (${xhr.status}).`));
    xhr.onerror = () => reject(new Error('Upload failed. Check your connection.'));
    xhr.send(form);
  });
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
