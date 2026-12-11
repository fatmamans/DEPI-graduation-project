import { apiRequest } from '../lib/api.js';

export async function startCheckout() {
  const { url } = await apiRequest('/billing/checkout', { method: 'POST', body: JSON.stringify({ plan: 'premium' }) });
  if (!url) throw new Error('No checkout URL returned.');
  window.location.assign(url);
}
