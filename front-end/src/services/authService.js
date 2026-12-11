import { apiRequest } from '../lib/api.js';

export async function register(details) {
  const data = await apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(details) });
  return { needsVerification: Boolean(data.needsVerification) };
}
export async function login({ email, password }) {
  const data = await apiRequest('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
  localStorage.setItem('token', data.token); return data.user;
}
export async function getMe() { const data = await apiRequest('/auth/me'); return data.user; }
export function logout() { localStorage.removeItem('token'); }
export const hasToken = () => Boolean(localStorage.getItem('token'));
export async function resendVerification(email) { return apiRequest('/auth/resend-verification', { method:'POST', body:JSON.stringify({email}) }); }
export async function requestPasswordReset(email) { return apiRequest('/auth/forgot-password', { method:'POST', body:JSON.stringify({email}) }); }
export async function resetPassword(password, token) { return apiRequest('/auth/reset-password', { method:'POST', body:JSON.stringify({password,token}) }); }
export async function changePassword(newPassword, currentPassword) { return apiRequest('/auth/change-password', { method:'POST', body:JSON.stringify({newPassword,currentPassword}) }); }
