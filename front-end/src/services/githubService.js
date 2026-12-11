import { apiRequest } from '../lib/api.js';

export async function getGithubRepositories(username, options = {}) {
  const params = new URLSearchParams();
  if (options.page) params.set('page', String(options.page));
  if (options.perPage) params.set('per_page', String(options.perPage));
  if (options.sort) params.set('sort', options.sort);
  if (options.direction) params.set('direction', options.direction);
  const query = params.toString();
  return apiRequest(`/github/${encodeURIComponent(username)}/repos${query ? `?${query}` : ''}`);
}

export async function getGithubRepository(username, repo) {
  return apiRequest(`/github/${encodeURIComponent(username)}/repos/${encodeURIComponent(repo)}`);
}
