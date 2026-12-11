import { ApiError } from './errors.js';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/$/, '');

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('token');
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, { ...options, headers });
  } catch (error) {
    throw new ApiError('network', error.message || 'Unable to reach the NuraFolio server.');
  }
  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => ({}))
    : await response.text().catch(() => '');
  if (!response.ok) {
    if (response.status === 401 && token) {
      localStorage.removeItem('token');
      window.dispatchEvent(new Event('nurafolio:unauthorized'));
    }
    const nestedError = data && typeof data === 'object' && data.error && typeof data.error === 'object' ? data.error : null;
    const message = typeof data === 'string' ? data : nestedError?.message || data.message || (typeof data.error === 'string' ? data.error : '') || 'Something went wrong.';
    const code = typeof data === 'object' ? nestedError?.code || data.code || (typeof data.error === 'string' ? data.error : '') || 'request_failed' : 'request_failed';
    throw new ApiError(code, message, data);
  }
  return data;
}

function handleUnauthorized(response, token) {
  if (response.status === 401 && token) {
    localStorage.removeItem('token');
    window.dispatchEvent(new Event('nurafolio:unauthorized'));
  }
}

export async function apiUpload(endpoint, file, kind) {
  const token = localStorage.getItem('token');
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'POST', body: file,
      headers: {
        'Content-Type': 'application/octet-stream',
        'X-File-Kind': kind,
        'X-File-Name': encodeURIComponent(file.name || 'upload'),
        'X-File-Type': file.type || (kind === 'cv' ? 'application/pdf' : /\.png$/i.test(file.name) ? 'image/png' : /\.webp$/i.test(file.name) ? 'image/webp' : 'image/jpeg'),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
  } catch (error) { throw new ApiError('network', error.message || 'Unable to reach the NuraFolio server.'); }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    handleUnauthorized(response, token);
    throw new ApiError(data.code || 'request_failed', data.message || 'File upload failed.', data);
  }
  return data;
}

export async function apiDownload(endpoint) {
  const token = localStorage.getItem('token');
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  } catch (error) { throw new ApiError('network', error.message || 'Unable to reach the NuraFolio server.'); }
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    handleUnauthorized(response, token);
    throw new ApiError(data.code || 'request_failed', data.message || 'Unable to download this file.', data);
  }
  return response.blob();
}
