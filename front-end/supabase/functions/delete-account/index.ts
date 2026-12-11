// POST /functions/v1/delete-account   { confirm: "DELETE" }
// Removes the user's files and auth user; database rows cascade from profiles/auth.users.
import { corsHeaders, errorResponse, HttpError, json, readJson, requireUser, serviceClient } from '../_shared/http.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  try {
    const user = await requireUser(req);
    const body = await readJson(req, 2_000);
    if (body.confirm !== 'DELETE') throw new HttpError(400, 'bad_request', 'Type DELETE to confirm.');

    const svc = serviceClient();
    const { data: sub } = await svc.from('subscriptions').select('id')
      .eq('user_id', user.id).eq('status', 'active').neq('plan_code', 'free').limit(1).maybeSingle();
    if (sub) {
      throw new HttpError(409, 'active_subscription', 'Cancel your Premium subscription before deleting your account.');
    }

    for (const bucket of ['cvs', 'avatars', 'portfolio-assets']) {
      const { data: files } = await svc.storage.from(bucket).list(user.id, { limit: 1000 });
      if (files?.length) await svc.storage.from(bucket).remove(files.map((f) => `${user.id}/${f.name}`));
    }
    const { error } = await svc.auth.admin.deleteUser(user.id);
    if (error) throw new Error(error.message);
    return json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
});
