import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

export const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': Deno.env.get('ALLOWED_ORIGIN') ?? '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  Vary: 'Origin',
};

export class HttpError extends Error {
  status: number;
  code: string;
  extra: Record<string, unknown>;
  constructor(status: number, code: string, message?: string, extra: Record<string, unknown> = {}) {
    super(message ?? code);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

export function errorResponse(e: unknown): Response {
  if (e instanceof HttpError) return json({ error: e.code, message: e.message, ...e.extra }, e.status);
  console.error('Unhandled error:', e);
  return json({ error: 'internal_error', message: 'Something went wrong.' }, 500);
}

export function serviceClient() {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// Verifies the caller's JWT with Supabase Auth and returns the user. Never trusts a user id
// sent in the request body.
export async function requireUser(req: Request) {
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
  if (!token) throw new HttpError(401, 'unauthorized', 'Please sign in.');
  const { data, error } = await serviceClient().auth.getUser(token);
  if (error || !data?.user) throw new HttpError(401, 'unauthorized', 'Your session has expired. Please sign in again.');
  return data.user;
}

export async function readJson(req: Request, maxBytes = 200_000): Promise<Record<string, any>> {
  const raw = await req.text();
  if (raw.length > maxBytes) throw new HttpError(413, 'payload_too_large', 'Request is too large.');
  try {
    const v = JSON.parse(raw);
    if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('not an object');
    return v;
  } catch {
    throw new HttpError(400, 'bad_request', 'Invalid JSON body.');
  }
}

// Maps a reserve_usage() refusal to an HTTP error.
export function usageRefusal(r: any): HttpError {
  if (r?.reason === 'limit_reached') {
    return new HttpError(429, 'limit_reached', 'You have used all AI generations for this month.', {
      used: r.used, limit: r.limit, plan_code: r.plan_code,
    });
  }
  if (r?.reason === 'cv_parse_limit') {
    return new HttpError(429, 'cv_parse_limit', 'CV import limit reached for this month.', { limit: r.limit });
  }
  if (r?.reason === 'in_progress') {
    return new HttpError(409, 'in_progress', 'Another generation is already running. Please wait for it to finish.');
  }
  return new HttpError(500, 'usage_error', 'Could not reserve usage.');
}
