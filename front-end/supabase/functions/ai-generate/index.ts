// POST /functions/v1/ai-generate
// modes: template | scratch | regenerate_section
// The server (not the browser) checks the plan, premium access and monthly limits,
// reserves usage BEFORE calling the model, and refunds it if the AI call fails.
import {
  corsHeaders, errorResponse, HttpError, json, readJson, requireUser, serviceClient, usageRefusal,
} from '../_shared/http.ts';
import { callModel, parseJsonLoose } from '../_shared/ai.ts';
import { languageName, regeneratePrompt, scratchPrompt, templatePrompt } from '../_shared/prompts.ts';
import {
  buildDocument, cleanLine, cleanSection, cleanText, hasMeaningfulInfo, normalizeInfo, REGENERABLE_TYPES,
  sanitizeAiContent, sanitizeAiDesign, sanitizeSectionRegeneration,
} from '../_shared/portfolioSchema.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ROLES = ['developer', 'designer', 'freelancer', 'student'];
const STYLES = ['technical-dark', 'editorial-calm', 'creative-bold'];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  let usageId: string | null = null;
  const svc = serviceClient();
  try {
    const user = await requireUser(req);
    const body = await readJson(req);
    const mode = body.mode;
    const lang = body.lang === 'ar' ? 'ar' : 'en';
    const language = languageName(lang);
    if (!['template', 'scratch', 'regenerate_section'].includes(mode)) {
      throw new HttpError(400, 'bad_request', 'Unknown mode.');
    }

    const info = normalizeInfo(body.info);

    // ---------- validate request + premium access BEFORE spending usage ----------
    let template: any = null;
    let description = '';
    let portfolio: any = null;
    let section: any = null;

    if (mode === 'template') {
      if (!UUID.test(String(body.templateId ?? ''))) throw new HttpError(400, 'bad_request', 'templateId is required.');
      if (!hasMeaningfulInfo(info)) throw new HttpError(400, 'not_enough_info', 'Add some information about yourself first.');
      const { data } = await svc.from('templates').select('*').eq('id', body.templateId).eq('is_active', true).maybeSingle();
      if (!data) throw new HttpError(404, 'template_not_found', 'Template not found.');
      template = data;
      const { data: allowed } = await svc.rpc('_can_use_template', { p_user: user.id, p_template: template.id });
      if (!allowed) throw new HttpError(403, 'premium_required', 'This template requires the Premium plan.');
    } else if (mode === 'scratch') {
      description = cleanText(body.prompt, 4000);
      if (description.length < 10) throw new HttpError(400, 'bad_request', 'Please describe the portfolio you want (at least 10 characters).');
    } else {
      if (!UUID.test(String(body.portfolioId ?? ''))) throw new HttpError(400, 'bad_request', 'portfolioId is required.');
      const { data } = await svc.from('portfolios').select('id,user_id,content').eq('id', body.portfolioId).maybeSingle();
      if (!data || data.user_id !== user.id) throw new HttpError(404, 'portfolio_not_found', 'Portfolio not found.');
      portfolio = data;
      // Prefer the section as currently edited in the browser (unsaved edits), else the saved one.
      const fromClient = cleanSection(body.section);
      const fromDb = (data.content?.sections ?? []).find((s: any) => s?.type === body.sectionId);
      section = fromClient && fromClient.type === body.sectionId ? fromClient : cleanSection(fromDb);
      if (!section || !REGENERABLE_TYPES.includes(section.type)) {
        throw new HttpError(400, 'bad_request', 'This section cannot be regenerated.');
      }
    }

    // ---------- reserve usage (atomic, per-user lock, limit enforced in SQL) ----------
    const kind = mode === 'template' ? 'generate_template' : mode === 'scratch' ? 'generate_scratch' : 'regenerate_section';
    const { data: reserved, error: rErr } = await svc.rpc('reserve_usage', {
      p_user: user.id, p_kind: kind, p_portfolio: portfolio?.id ?? null,
    });
    if (rErr) throw new Error(rErr.message);
    if (!reserved?.ok) throw usageRefusal(reserved);
    usageId = reserved.usage_id;

    // ---------- call the model ----------
    let prompt;
    if (mode === 'template') {
      prompt = templatePrompt({ language, templateName: template.name, category: template.category, info });
    } else if (mode === 'scratch') {
      const role = ROLES.includes(body.role) ? body.role : '';
      const style = STYLES.includes(body.style) ? body.style : '';
      prompt = scratchPrompt({ language, description, role, style, info });
    } else {
      prompt = regeneratePrompt({
        language, section, info, instruction: cleanLine(body.instruction, 300) || undefined,
      });
    }
    const raw = parseJsonLoose(await callModel({ ...prompt, maxTokens: mode === 'regenerate_section' ? 2000 : 4000 }));

    // ---------- validate + build (AI can only influence wording/design, never facts) ----------
    if (mode === 'regenerate_section') {
      const result = sanitizeSectionRegeneration(raw, section, info, '');
      const changed = Object.values(result.text).some(Boolean) || Object.keys(result.items).length > 0;
      if (!changed) {
        await svc.rpc('finish_usage', { p_usage: usageId, p_status: 'refunded', p_error: 'nothing_usable' });
        usageId = null;
        throw new HttpError(422, 'nothing_new', 'The AI could not improve this section using your facts. You were not charged.');
      }
      await svc.rpc('finish_usage', { p_usage: usageId, p_status: 'succeeded' });
      usageId = null;
      return json({ result, usage: { used: reserved.used, limit: reserved.limit } });
    }

    let doc;
    let ai;
    if (mode === 'template') {
      ai = sanitizeAiContent(raw.content ?? raw, info, '');
      doc = buildDocument({ info, ai, config: template.config, lang, title: cleanLine(body.title, 120) || `${info.full_name || 'My'} — ${template.name}` });
    } else {
      ai = sanitizeAiContent(raw.content ?? {}, info, description);
      const design = sanitizeAiDesign(raw.design ?? {});
      doc = buildDocument({ info, ai, config: design, lang, title: cleanLine(body.title, 120) || `${info.full_name || 'AI'} — Portfolio` });
    }

    const { data: row, error: iErr } = await svc.from('portfolios').insert({
      user_id: user.id,
      title: doc.meta.title || 'Untitled portfolio',
      creation_method: mode === 'template' ? 'template' : 'ai',
      template_id: template?.id ?? null,
      prompt: mode === 'scratch' ? description : null,
      content: doc,
    }).select('id').single();
    if (iErr) throw new Error(iErr.message);

    await svc.rpc('finish_usage', { p_usage: usageId, p_status: 'succeeded', p_portfolio: row.id });
    usageId = null;

    const aiFieldCount = [ai.headline, ai.tagline, ai.about, ai.contactBody].filter(Boolean).length
      + Object.keys(ai.experience).length + Object.keys(ai.education).length + Object.keys(ai.projects).length;
    return json({
      portfolio_id: row.id,
      content: doc,
      usage: { used: reserved.used, limit: reserved.limit },
      // If the AI text was fully rejected by the fact checks, the portfolio still contains the user's own wording.
      ai_text_used: aiFieldCount > 0,
    });
  } catch (e) {
    if (usageId) {
      // Any failure after reserving => give the generation back.
      await svc.rpc('finish_usage', {
        p_usage: usageId, p_status: 'refunded', p_error: e instanceof Error ? e.message.slice(0, 300) : 'failed',
      });
    }
    if (e instanceof HttpError) return errorResponse(e);
    console.error('ai-generate failed:', e);
    return errorResponse(new HttpError(502, 'ai_failed', 'The AI request failed. You were not charged — please try again.'));
  }
});
