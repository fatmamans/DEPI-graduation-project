import { apiRequest } from '../lib/api.js';
export async function deleteAccount() {
  return apiRequest('/account', { method: 'DELETE', body: JSON.stringify({ confirm: 'DELETE' }) });
}
