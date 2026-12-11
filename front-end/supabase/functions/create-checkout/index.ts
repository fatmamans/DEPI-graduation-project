// POST /functions/v1/create-checkout  { plan: "premium" }  ->  { url }
// Returns 501 payments_not_configured until PAYMENT_PROVIDER + keys are set. It never grants
// Premium itself: only the verified webhook (payment-webhook) can do that.
import { corsHeaders, errorResponse, HttpError, json, readJson, requireUser, serviceClient } from '../_shared/http.ts';
import { createStripeCheckout } from '../_shared/stripe.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  try {
    const user = await requireUser(req);
    const body = await readJson(req, 2_000);
    if (body.plan !== 'premium') throw new HttpError(400, 'bad_request', 'Unknown plan.');

    const provider = (Deno.env.get('PAYMENT_PROVIDER') ?? '').toLowerCase();
    if (!provider) throw new HttpError(501, 'payments_not_configured', 'Payments are not configured yet.');

    const svc = serviceClient();
    const { data: plan } = await svc.from('plans').select('code,is_active').eq('code', 'premium').maybeSingle();
    if (!plan?.is_active) throw new HttpError(400, 'bad_request', 'Plan is not available.');

    const { data: active } = await svc.rpc('_effective_plan', { p_user: user.id });
    if (active?.code === 'premium') throw new HttpError(409, 'already_premium', 'You already have Premium.');

    const site = (Deno.env.get('SITE_URL') ?? '').replace(/\/$/, '');
    if (!site) throw new HttpError(501, 'payments_not_configured', 'SITE_URL is not configured.');

    if (provider === 'stripe') {
      const url = await createStripeCheckout({
        userId: user.id, email: user.email,
        successUrl: `${site}/app/plan?payment=success`,
        cancelUrl: `${site}/app/plan?payment=cancelled`,
      });
      return json({ url });
    }
    throw new HttpError(501, 'payments_not_configured', `Payment provider "${provider}" has no adapter yet.`);
  } catch (e) {
    return errorResponse(e);
  }
});
