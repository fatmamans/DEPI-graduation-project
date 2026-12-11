/**
 * AI service: the ONLY file that talks to the AI provider.
 *
 * It uses an OpenAI-compatible Chat Completions API:
 *   POST {AI_BASE_URL}/chat/completions
 *
 * To switch to a different provider later, change only this file.
 *
 * Environment variables (all read at call time, never hardcoded):
 *   AI_BASE_URL    e.g. https://api.openai.com/v1
 *   AI_API_KEY     secret key (never logged, never returned)
 *   AI_MODEL       model name
 *   AI_TIMEOUT_MS  request timeout in ms (default 90000)
 */
const { AppError } = require('../utils/errors.cjs');
const prompts = require('./prompts.cjs');

const DEFAULT_TIMEOUT_MS = 30000;

/** Read and check the configuration. Throws a controlled 503 if incomplete. */
function getConfig() {
  const baseUrl = (process.env.AI_BASE_URL || '').trim();
  const apiKey = (process.env.AI_API_KEY || '').trim();
  const model = (process.env.AI_MODEL || '').trim();

  const missing = [];
  if (!baseUrl) missing.push('AI_BASE_URL');
  if (!apiKey) missing.push('AI_API_KEY');
  if (!model) missing.push('AI_MODEL');

  if (missing.length > 0) {
    throw new AppError(
      503,
      'AI_NOT_CONFIGURED',
      `The AI service is not configured. Missing environment variables: ${missing.join(', ')}.`
    );
  }

  try {
    const parsed = new URL(baseUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('bad protocol');
  } catch {
    throw new AppError(503, 'AI_NOT_CONFIGURED', 'AI_BASE_URL is not a valid http(s) URL.');
  }

  const timeout = Number(process.env.AI_TIMEOUT_MS);
  const timeoutMs = Number.isFinite(timeout) && timeout > 0 ? timeout : DEFAULT_TIMEOUT_MS;

  return { baseUrl: baseUrl.replace(/\/+$/, ''), apiKey, model, timeoutMs };
}

function isTimeoutError(err) {
  return err && (err.name === 'TimeoutError' || err.name === 'AbortError');
}

/** Convert a non-2xx provider response into an AppError (never includes secrets). */
function mapProviderError(status) {
  if (status === 401 || status === 403) {
    return new AppError(502, 'AI_AUTH_FAILED', 'The AI provider rejected the server credentials. Check AI_API_KEY and AI_MODEL.');
  }
  if (status === 429) {
    return new AppError(429, 'AI_RATE_LIMITED', 'The AI provider rate limit was exceeded. Please try again later.');
  }
  if (status >= 500) {
    return new AppError(503, 'AI_UNAVAILABLE', 'The AI service is temporarily unavailable. Please try again later.');
  }
  return new AppError(502, 'AI_PROVIDER_ERROR', 'The AI provider rejected the request.');
}

/**
 * Send one chat completion request and return the generated text.
 * @param {{systemPrompt: string, userPrompt: string}} messages
 * @returns {Promise<string>}
 */
async function generateText({ systemPrompt, userPrompt }) {
  const { baseUrl, apiKey, model, timeoutMs } = getConfig();

  let response;
  try {
    response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        reasoning_effort: 'medium',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    if (isTimeoutError(err)) {
      throw new AppError(504, 'AI_TIMEOUT', 'The AI service took too long to respond.');
    }
    throw new AppError(503, 'AI_UNAVAILABLE', 'Could not reach the AI service. Please try again later.');
  }

  if (!response.ok) throw mapProviderError(response.status);
  let data;
  try {
    data = await response.json();
  } catch (err) {
    if (isTimeoutError(err)) {
      throw new AppError(504, 'AI_TIMEOUT', 'The AI service took too long to respond.');
    }
    throw new AppError(502, 'AI_INVALID_RESPONSE', 'The AI provider returned a malformed response.');
  }

  // OpenAI-compatible shape: { choices: [ { message: { content: "..." } } ] }
  const content = data && data.choices && data.choices[0] && data.choices[0].message
    ? data.choices[0].message.content
    : undefined;

  if (typeof content !== 'string' || content.trim() === '') {
    throw new AppError(502, 'AI_INVALID_RESPONSE', 'The AI provider returned an empty or unsupported response.');
  }
  return content.trim();
}

/** Generate an About Me text. `input` must already be validated. */
function generateAboutMe(input) {
  return generateText(prompts.buildAboutMePrompt(input));
}

/** Generate a project description. `input` must already be validated. */
function generateProjectDescription(input) {
  return generateText(prompts.buildProjectDescriptionPrompt(input));
}

module.exports = { generateAboutMe, generateProjectDescription, generateText };
