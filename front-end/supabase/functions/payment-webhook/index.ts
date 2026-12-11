// POST /functions/v1/payment-webhook   (called by the payment provider, not the browser)
// Deployed with verify_jwt = false. Security = provider signature over the raw body.
// Idempotent: each provider event id is processed once (webhook_events table).
import { json, serviceClient } from '../_shared/http.ts';
import { stripeRequest, verifyStripeSignature } from '../_shared/stripe.ts';

const PROVIDER = 'stripe';

function userIdFromInvoice(inv: any): string | null {
  return inv?.subscription_details?.metadata?.user_id
    ?? inv?.parent?.subscription_details?.metadata?.user_id
    ?? inv?.metadata?.user_id
    ?? null;
}
function subIdFromInvoice(inv: any): string | null {
  return inv?.subscription ?? inv?.parent?.subscription_details?.subscription ?? null;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const raw = await req.text();
  if (!(await verifyStripeSignature(raw, req.headers.get('stripe-signature')))) {
    return json({ error: 'invalid_signature' }, 400);
  }

  let event: any;
  try { event = JSON.parse(raw); } catch { return json({ error: 'bad_request' }, 400); }

  const svc = serviceClient();
  try {
    const { data: firstTime } = await svc.rpc('record_webhook_event', { p_provider: PROVIDER, p_event_id: String(event.id) });
    if (!firstTime) return json({ received: true, duplicate: true });

    const obj = event.data?.object ?? {};

    if (event.type === 'invoice.paid' || event.type === 'invoice.payment_failed') {
      const subId = subIdFromInvoice(obj);
      let userId = userIdFromInvoice(obj);
      if (!userId && subId) {
        const sub = await stripeRequest(`/subscriptions/${subId}`);
        userId = sub?.metadata?.user_id ?? null;
      }
      if (!userId) throw new Error('webhook: cannot determine user');

      const amount = Number(obj.amount_paid ?? obj.amount_due ?? 0);
      const currency = String(obj.currency ?? 'usd').toUpperCase();

      if (event.type === 'invoice.paid') {
        const period = obj.lines?.data?.[0]?.period;
        if (!period?.start || !period?.end || !subId) throw new Error('webhook: missing period/subscription');
        const { error } = await svc.rpc('activate_subscription', {
          p_user: userId, p_plan: 'premium', p_provider: PROVIDER, p_provider_subscription: subId,
          p_period_start: new Date(period.start * 1000).toISOString(),
          p_period_end: new Date(period.end * 1000).toISOString(),
          p_provider_payment: String(obj.id), p_amount_cents: amount, p_currency: currency,
        });
        if (error) throw new Error(error.message);
      } else {
        await svc.rpc('mark_payment_failed', {
          p_user: userId, p_plan: 'premium', p_provider: PROVIDER, p_provider_payment: String(obj.id),
          p_amount_cents: amount, p_currency: currency,
        });
      }
    } else if (event.type === 'customer.subscription.deleted') {
      await svc.rpc('cancel_subscription_by_provider', { p_provider: PROVIDER, p_provider_subscription: String(obj.id), p_at_period_end: false });
    } else if (event.type === 'customer.subscription.updated') {
      await svc.rpc('cancel_subscription_by_provider', {
        p_provider: PROVIDER, p_provider_subscription: String(obj.id), p_at_period_end: !!obj.cancel_at_period_end,
      });
    }
    return json({ received: true });
  } catch (e) {
    console.error('payment-webhook error:', e);
    // Let the provider retry: forget we saw the event.
    await svc.from('webhook_events').delete().eq('provider', PROVIDER).eq('event_id', String(event.id));
    return json({ error: 'processing_failed' }, 500);
  }
});
