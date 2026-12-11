import { HttpError } from './http.ts';

// Provider-agnostic text generation. To add a provider, add a branch in callModel().
//   AI_PROVIDER = anthropic | openai (any OpenAI-compatible chat completions API)
//   AI_API_KEY, AI_MODEL, AI_BASE_URL (optional)

export interface ModelRequest {
  system: string;
  user: string;
  maxTokens?: number;
}

export async function callModel({ system, user, maxTokens = 4000 }: ModelRequest): Promise<string> {
  const provider = (Deno.env.get('AI_PROVIDER') ?? 'anthropic').toLowerCase();
  const key = Deno.env.get('AI_API_KEY');
  if (!key) {
    throw new HttpError(503, 'ai_not_configured', 'AI is not configured yet. Set AI_API_KEY in the Edge Function secrets.');
  }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 90_000);
  try {
    if (provider === 'anthropic') {
      const model = Deno.env.get('AI_MODEL') ?? 'claude-sonnet-5-5';
      const res = await fetch(Deno.env.get('AI_BASE_URL') ?? 'https://api.anthropic.com/v1/messages', {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({ model, max_tokens: maxTokens, system, messages: [{ role: 'user', content: user }] }),
      });
      if (!res.ok) throw new Error(`anthropic ${res.status}: ${(await res.text()).slice(0, 300)}`);
      const data = await res.json();
      const text = (data.content ?? []).filter((b: any) => b.type === 'text').map((b: any) => b.text).join('');
      if (!text) throw new Error('empty model response');
      return text;
    }

    if (provider === 'openai') {
      const model = Deno.env.get('AI_MODEL');
      if (!model) throw new HttpError(503, 'ai_not_configured', 'Set AI_MODEL for the openai provider.');
      const base = (Deno.env.get('AI_BASE_URL') ?? 'https://api.openai.com/v1').replace(/\/$/, '');
      const res = await fetch(`${base}/chat/completions`, {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model,
          max_tokens: maxTokens,
          response_format: { type: 'json_object' },
          messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
        }),
      });
      if (!res.ok) throw new Error(`openai ${res.status}: ${(await res.text()).slice(0, 300)}`);
      const data = await res.json();
      const text = data.choices?.[0]?.message?.content;
      if (!text) throw new Error('empty model response');
      return text;
    }

    throw new HttpError(503, 'ai_not_configured', `Unknown AI_PROVIDER "${provider}".`);
  } finally {
    clearTimeout(timer);
  }
}

// Models sometimes wrap JSON in code fences or add a sentence before it.
export function parseJsonLoose(text: string): Record<string, any> {
  const cleaned = text.replace(/```(?:json)?/gi, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end <= start) throw new Error('model did not return JSON');
  const v = JSON.parse(cleaned.slice(start, end + 1));
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('model JSON is not an object');
  return v;
}
