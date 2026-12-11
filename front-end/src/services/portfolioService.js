import { ApiError } from '../lib/errors.js';
import { apiRequest } from '../lib/api.js';
import { cleanDocument } from '../lib/portfolioSchema.js';

export async function listPortfolios() { const data = await apiRequest('/portfolios'); return data.portfolios || []; }
export async function getPortfolio(id) { const data = await apiRequest(`/portfolios/${encodeURIComponent(id)}`); return data.portfolio || null; }
export async function createPortfolio({ title, method, templateId, prompt, content }) {
  const data = await apiRequest('/portfolios', { method: 'POST', body: JSON.stringify({ title, creation_method: method || 'template', template_id: templateId ?? null, prompt: prompt ?? null, content: cleanDocument(content) }) });
  return data.portfolio.id;
}
export async function savePortfolio(id, { title, content }) {
  await apiRequest(`/portfolios/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify({ title, content: cleanDocument(content) }) });
}
export async function deletePortfolio(id) { await apiRequest(`/portfolios/${encodeURIComponent(id)}`, { method: 'DELETE' }); }
export async function duplicatePortfolio(id) {
  const data = await apiRequest(`/portfolios/${encodeURIComponent(id)}/duplicate`, { method: 'POST' });
  return data.portfolio?.id;
}
export async function checkSlug(slug, portfolioId) {
  const params = new URLSearchParams({ slug, ...(portfolioId ? { portfolioId } : {}) });
  const data = await apiRequest(`/portfolios/check-slug?${params.toString()}`);
  return Boolean(data.available);
}
export async function publishPortfolio(id, slug) {
  try { const data = await apiRequest(`/portfolios/${encodeURIComponent(id)}/publish`, { method: 'POST', body: JSON.stringify({ slug }) }); return data.portfolio; }
  catch (error) { if (/already taken/i.test(error.message)) throw new ApiError('slug_taken', error.message); if (/slug/i.test(error.message)) throw new ApiError('slug_invalid', error.message); throw error; }
}
export async function unpublishPortfolio(id) { const data = await apiRequest(`/portfolios/${encodeURIComponent(id)}/unpublish`, { method: 'POST' }); return data.portfolio; }
export async function getPublished(slug) { const data = await apiRequest(`/public/portfolio/${encodeURIComponent(slug)}`); return data.portfolio || null; }
export const hasUnpublishedChanges = (p) => p.status === 'published' && p.published_at && new Date(p.updated_at).getTime() - new Date(p.published_at).getTime() > 1500;
