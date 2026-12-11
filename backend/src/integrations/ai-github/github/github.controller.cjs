/**
 * GitHub controller: validates the HTTP request, calls the service,
 * and sends the JSON response. No GitHub communication happens here.
 */
const { AppError } = require('../utils/errors.cjs');
const githubService = require('./github.service.cjs');

// GitHub usernames: 1-39 chars, letters/digits/single hyphens, no leading or trailing hyphen.
const USERNAME_REGEX = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;
// Repository names: letters, digits, dot, underscore, hyphen (max 100 chars).
const REPO_NAME_REGEX = /^[A-Za-z0-9._-]{1,100}$/;

const ALLOWED_SORT = ['created', 'updated', 'pushed', 'full_name'];
const ALLOWED_DIRECTION = ['asc', 'desc'];

function validateUsername(username) {
  if (typeof username !== 'string' || !USERNAME_REGEX.test(username)) {
    throw new AppError(400, 'GITHUB_INVALID_USERNAME', 'The GitHub username is not valid.');
  }
  return username;
}

function validateRepoName(repo) {
  if (typeof repo !== 'string' || !REPO_NAME_REGEX.test(repo) || repo === '.' || repo === '..') {
    throw new AppError(400, 'GITHUB_INVALID_REPO_NAME', 'The repository name is not valid.');
  }
  return repo;
}

/** Parse a query value like "20" into an integer, with default and range checks. */
function parseIntegerQuery(raw, name, { defaultValue, min, max }) {
  if (raw === undefined) return defaultValue;
  if (typeof raw !== 'string' || !/^\d+$/.test(raw)) {
    throw new AppError(400, 'GITHUB_INVALID_QUERY', `"${name}" must be a whole number.`);
  }
  const value = Number(raw);
  if (value < min || value > max) {
    throw new AppError(400, 'GITHUB_INVALID_QUERY', `"${name}" must be between ${min} and ${max}.`);
  }
  return value;
}

function parseChoiceQuery(raw, name, allowed) {
  if (raw === undefined) return undefined;
  if (typeof raw !== 'string' || !allowed.includes(raw)) {
    throw new AppError(400, 'GITHUB_INVALID_QUERY', `"${name}" must be one of: ${allowed.join(', ')}.`);
  }
  return raw;
}

/** GET /:username/repos */
async function listUserRepositories(req, res) {
  const username = validateUsername(req.params.username);

  const options = {
    page: parseIntegerQuery(req.query.page, 'page', { defaultValue: 1, min: 1, max: 10000 }),
    perPage: parseIntegerQuery(req.query.per_page, 'per_page', { defaultValue: 20, min: 1, max: 100 }),
    sort: parseChoiceQuery(req.query.sort, 'sort', ALLOWED_SORT),
    direction: parseChoiceQuery(req.query.direction, 'direction', ALLOWED_DIRECTION),
  };

  const data = await githubService.getUserRepositories(username, options);
  res.status(200).json({ success: true, data });
}

/** GET /:username/repos/:repo */
async function getRepositoryDetails(req, res) {
  const username = validateUsername(req.params.username);
  const repo = validateRepoName(req.params.repo);

  const repository = await githubService.getRepository(username, repo);
  res.status(200).json({ success: true, data: { repository } });
}

module.exports = { listUserRepositories, getRepositoryDetails };
