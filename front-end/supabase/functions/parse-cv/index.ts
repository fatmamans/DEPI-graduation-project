// POST /functions/v1/parse-cv   { text: string, lang?: 'en'|'ar' }
// The browser extracts the PDF text (so the PDF itself never has to leave Storage) and sends
// the text here. Capped per month by the plan; does not consume a portfolio generation.
import {
  corsHeaders, errorResponse, HttpError, json, readJson, requireUser, serviceClient, usageRefusal,
} from '../_shared/http.ts';
import { callModel, parseJsonLoose } from '../_shared/ai.ts';
import { cvPrompt, languageName } from '../_shared/prompts.ts';
import { normalizeInfo } from '../_shared/portfolioSchema.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const svc = serviceClient();
  let usageId: string | null = null;
  try {
    const user = await requireUser(req);
    const body = await readJson(req, 150_000);
    const text = typeof body.text === 'string' ? body.text.replace(/\u0000/g, '').trim().slice(0, 40_000) : '';
    if (text.length < 80) {
      throw new HttpError(400, 'cv_unreadable', 'We could not read text from this CV. Scanned/image-only PDFs are not supported yet.');
    }

    const { data: reserved, error } = await svc.rpc('reserve_usage', { p_user: user.id, p_kind: 'cv_parse', p_portfolio: null });
    if (error) throw new Error(error.message);
    if (!reserved?.ok) throw usageRefusal(reserved);
    usageId = reserved.usage_id;

    const p = cvPrompt({ language: languageName(body.lang === 'ar' ? 'ar' : 'en'), cvText: text });
    const raw = parseJsonLoose(await callModel({ ...p, maxTokens: 4000 }));
    // Anything the model returns is re-validated; entries get fresh ids.
    const info = normalizeInfo(raw);

    await svc.rpc('finish_usage', { p_usage: usageId, p_status: 'succeeded' });
    usageId = null;
    return json({
      info,
      counts: { experiences: info.experiences.length, education: info.education.length, skills: info.skills.length, projects: info.projects.length },
    });
  } catch (e) {
    if (usageId) await svc.rpc('finish_usage', { p_usage: usageId, p_status: 'refunded', p_error: 'failed' });
    if (e instanceof HttpError) return errorResponse(e);
    console.error('parse-cv failed:', e);
    return errorResponse(new HttpError(502, 'ai_failed', 'Could not read the CV right now. Please try again.'));
  }
});
