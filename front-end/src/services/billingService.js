
import { apiRequest } from '../lib/api.js';

export async function startCheckout() {
  const { url } = await apiRequest('/billing/checkout', {
    method: 'POST',
    body: JSON.stringify({ plan: 'premium' }),
  });

  if (!url) throw new Error('No checkout URL returned.');
  window.location.assign(url);
}

// Local development only: simulate a payment result.
export async function simulateDemoCheckout(outcome) {
  if (!import.meta.env.DEV) {
    throw new Error('Demo checkout is only available in development.');
  }

  if (!['success', 'failure'].includes(outcome)) {
    throw new Error('Invalid demo payment outcome.');
  }

  return apiRequest('/billing/demo-checkout', {
    method: 'POST',
    body: JSON.stringify({ outcome }),
  });
}
