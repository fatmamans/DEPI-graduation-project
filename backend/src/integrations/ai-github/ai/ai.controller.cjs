/**
 * AI controller: validates the request body, calls the AI service, and returns JSON.
 * Limits on input size protect the AI provider from huge (and costly) prompts.
 */
const { AppError } = require('../utils/errors.cjs');
const { readString, readStringArray, readChoice, throwIfErrors } = require('../utils/validation.cjs');
const aiService = require('./ai.service.cjs');

const LANGUAGES = { english: 'English', en: 'English', arabic: 'Arabic', ar: 'Arabic' };
const TONES = {
  professional: 'professional',
  friendly: 'friendly',
  confident: 'confident',
  creative: 'creative',
  formal: 'formal',
  casual: 'casual',
};

/** The body must be a JSON object (not missing, an array, or a string). */
function ensureObjectBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError(400, 'INVALID_INPUT', 'The request body must be a JSON object.');
  }
  return body;
}

function readLanguageAndTone(body, errors) {
  return {
    preferredLanguage: readChoice(body, 'preferredLanguage', { choices: LANGUAGES, defaultValue: 'English', errors }),
    tone: readChoice(body, 'tone', { choices: TONES, defaultValue: 'professional', errors }),
  };
}

function validateAboutMeBody(rawBody) {
  const body = ensureObjectBody(rawBody);
  const errors = [];

  const input = {
    fullName: readString(body, 'fullName', { required: true, max: 100, errors }),
    professionalTitle: readString(body, 'professionalTitle', { required: true, max: 100, errors }),
    skills: readStringArray(body, 'skills', { required: true, maxItems: 30, maxItemLength: 200, errors }),
    experience: readString(body, 'experience', { max: 1500, errors }),
    education: readString(body, 'education', { max: 500, errors }),
    achievements: readStringArray(body, 'achievements', { maxItems: 10, maxItemLength: 300, errors }),
    ...readLanguageAndTone(body, errors),
  };

  throwIfErrors(errors);
  return input;
}

function validateProjectBody(rawBody) {
  const body = ensureObjectBody(rawBody);
  const errors = [];

  const input = {
    projectName: readString(body, 'projectName', { required: true, max: 100, errors }),
    description: readString(body, 'description', { required: true, max: 1500, errors }),
    technologies: readStringArray(body, 'technologies', { maxItems: 30, maxItemLength: 50, errors }),
    features: readStringArray(body, 'features', { maxItems: 15, maxItemLength: 200, errors }),
    role: readString(body, 'role', { max: 100, errors }),
    repositoryUrl: readString(body, 'repositoryUrl', { max: 300, errors }),
    ...readLanguageAndTone(body, errors),
  };

  if (input.repositoryUrl) {
    try {
      const url = new URL(input.repositoryUrl);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('bad protocol');
    } catch {
      errors.push('"repositoryUrl" must be a valid http(s) URL.');
    }
  }

  throwIfErrors(errors);
  return input;
}

/** POST /about-me */
async function createAboutMe(req, res) {
  const input = validateAboutMeBody(req.body);
  const content = await aiService.generateAboutMe(input);
  res.status(200).json({
    success: true,
    data: { content, preferredLanguage: input.preferredLanguage, tone: input.tone },
  });
}

/** POST /project-description */
async function createProjectDescription(req, res) {
  const input = validateProjectBody(req.body);
  const content = await aiService.generateProjectDescription(input);
  res.status(200).json({
    success: true,
    data: {
      projectName: input.projectName,
      content,
      preferredLanguage: input.preferredLanguage,
      tone: input.tone,
    },
  });
}

module.exports = { createAboutMe, createProjectDescription };
