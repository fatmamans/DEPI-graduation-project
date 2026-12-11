// Reference payment adapter (Stripe). It has NOT been tested against a live Stripe account.
// To use another gateway (Paymob, Fawry, Paddle, ...), add an adapter exposing the same
// two things: createCheckout() and verifyWebhook() -> normalised events (see payment-webhook).
import { HttpError } from './http.ts';

const API = 'https://api.stripe.com/v1';

function secret(): string {
  const k = Deno.env.get('STRIPE_SECRET_KEY');
  if (!k) throw new HttpError(501, 'payments_not_configured', 'Payments are not configured yet.');
  return k;
}

export async function stripeRequest(path: string, params?: URLSearchParams, method = params ? 'POST' : 'GET') {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${secret()}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`stripe ${res.status}: ${data?.error?.message ?? 'request failed'}`);
  return data;
}

export async function createStripeCheckout(opts: { userId: string; email?: string | null; successUrl: string; cancelUrl: string }) {
  const price = Deno.env.get('STRIPE_PRICE_ID_PREMIUM');
  if (!price) throw new HttpError(501, 'payments_not_configured', 'Premium price is not configured yet.');
  const p = new URLSearchParams();
  p.set('mode', 'subscription');
  p.set('line_items[0][price]', price);
  p.set('line_items[0][quantity]', '1');
  p.set('client_reference_id', opts.userId);
  p.set('metadata[user_id]', opts.userId);
  p.set('subscription_data[metadata][user_id]', opts.userId);
  p.set('success_url', opts.successUrl);
  p.set('cancel_url', opts.cancelUrl);
  if (opts.email) p.set('customer_email', opts.email);
  const session = await stripeRequest('/checkout/sessions', p);
  return session.url as string;
}

function hex(buf: ArrayBuffer) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

// Verifies the Stripe-Signature header against the RAW request body.
export async function verifyStripeSignature(raw: string, header: string | null, toleranceSec = 300): Promise<boolean> {
  const whsec = Deno.env.get('STRIPE_WEBHOOK_SECRET');
  if (!whsec || !header) return false;
  const parts = header.split(',').map((s) => s.trim().split('='));
  const t = parts.find((p) => p[0] === 't')?.[1];
  const sigs = parts.filter((p) => p[0] === 'v1').map((p) => p[1]);
  if (!t || sigs.length === 0) return false;
  if (Math.abs(Date.now() / 1000 - Number(t)) > toleranceSec) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(whsec), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const expected = hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${t}.${raw}`)));
  return sigs.some((s) => safeEqual(s, expected));
}
