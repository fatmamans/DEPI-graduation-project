import { apiRequest } from '../lib/api.js';

export const generateFromTemplate = (payload) => apiRequest('/ai/generate', { method: 'POST', body: JSON.stringify({ ...payload, mode: 'template' }) });
export const generateFromScratch = (payload) => apiRequest('/ai/generate', { method: 'POST', body: JSON.stringify({ ...payload, mode: 'scratch' }) });
export const regenerateSection = ({ portfolioId, section, info, lang, instruction }) => apiRequest('/ai/generate', {
  method: 'POST', body: JSON.stringify({ mode: 'regenerate_section', portfolioId, sectionId: section.type, section, info, lang, instruction }),
});

// Short-form AI writing helpers supplied by the AI & GitHub integration package.
export async function generateAboutMe(payload) {
  const response = await apiRequest('/ai/about-me', { method: 'POST', body: JSON.stringify(payload) });
  return response.data;
}

export async function generateProjectDescription(payload) {
  const response = await apiRequest('/ai/project-description', { method: 'POST', body: JSON.stringify(payload) });
  return response.data;
}
