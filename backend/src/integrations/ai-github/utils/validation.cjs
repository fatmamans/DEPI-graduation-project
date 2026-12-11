/**
 * Small input-validation helpers used by the AI controller.
 * Each helper pushes a readable message into the `errors` array instead of
 * throwing, so we can report ALL problems in a single response.
 */
const { AppError } = require('./errors.cjs');

// Remove invisible control characters (keeps normal newlines and tabs).
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

function cleanString(value) {
  return value.replace(CONTROL_CHARS, '').trim();
}

/** Read a string field. Returns the cleaned string or undefined. */
function readString(body, field, { required = false, max, errors }) {
  const value = body[field];

  if (value === undefined || value === null) {
    if (required) errors.push(`"${field}" is required.`);
    return undefined;
  }
  if (typeof value !== 'string') {
    errors.push(`"${field}" must be a string.`);
    return undefined;
  }

  const cleaned = cleanString(value);
  if (!cleaned) {
    if (required) errors.push(`"${field}" is required and cannot be empty.`);
    return undefined;
  }
  if (cleaned.length > max) {
    errors.push(`"${field}" must be at most ${max} characters.`);
    return undefined;
  }
  return cleaned;
}

/** Read an array of strings. Returns a (possibly empty) array of cleaned strings. */
function readStringArray(body, field, { required = false, maxItems, maxItemLength, errors }) {
  const value = body[field];

  if (value === undefined || value === null) {
    if (required) errors.push(`"${field}" is required.`);
    return [];
  }
  if (!Array.isArray(value)) {
    errors.push(`"${field}" must be an array of strings.`);
    return [];
  }
  if (value.length > maxItems) {
    errors.push(`"${field}" can contain at most ${maxItems} items.`);
    return [];
  }

  const result = [];
  for (const item of value) {
    if (typeof item !== 'string') {
      errors.push(`Every item in "${field}" must be a string.`);
      return [];
    }
    const cleaned = cleanString(item);
    if (!cleaned) continue; // silently skip blank items
    if (cleaned.length > maxItemLength) {
      errors.push(`Each item in "${field}" must be at most ${maxItemLength} characters.`);
      return [];
    }
    result.push(cleaned);
  }

  if (required && result.length === 0) errors.push(`"${field}" must contain at least one item.`);
  return result;
}

/**
 * Read a value that must be one of a fixed set of choices.
 * `choices` maps accepted lowercase inputs to a canonical value.
 */
function readChoice(body, field, { choices, defaultValue, errors }) {
  const value = body[field];
  if (value === undefined || value === null || value === '') return defaultValue;

  if (typeof value === 'string') {
    const canonical = choices[value.trim().toLowerCase()];
    if (canonical) return canonical;
  }
  const allowed = [...new Set(Object.values(choices))].join(', ');
  errors.push(`"${field}" must be one of: ${allowed}.`);
  return defaultValue;
}

/** Throw a 400 error if any validation problems were collected. */
function throwIfErrors(errors) {
  if (errors.length > 0) {
    throw new AppError(400, 'INVALID_INPUT', 'The request data is invalid.', errors);
  }
}

module.exports = { readString, readStringArray, readChoice, throwIfErrors };
