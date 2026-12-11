/**
 * Shared error handling for the GitHub and AI modules.
 *
 * Services and controllers throw `AppError` when something is wrong that we
 * understand (bad input, user not found, AI timeout, ...). The `errorHandler`
 * middleware turns it into the standard JSON error response:
 *
 *   { "success": false, "error": { "code": "...", "message": "..." } }
 */

class AppError extends Error {
  /**
   * @param {number} statusCode HTTP status code to send (e.g. 400, 404, 502).
   * @param {string} code       Short machine-readable code (e.g. "GITHUB_USER_NOT_FOUND").
   * @param {string} message    Human-readable message that is safe to show to users.
   * @param {*} [details]       Optional extra info (e.g. a list of validation problems).
   */
  constructor(statusCode, code, message, details) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    if (details !== undefined) this.details = details;
  }
}

/**
 * Express error-handling middleware (4 arguments are required by Express).
 * Never leaks stack traces or secrets in the response body.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  // Errors produced by express.json(): malformed JSON or body too large.
  if (err && err.type === 'entity.parse.failed') {
    err = new AppError(400, 'INVALID_JSON', 'The request body is not valid JSON.');
  } else if (err && err.type === 'entity.too.large') {
    err = new AppError(413, 'PAYLOAD_TOO_LARGE', 'The request body is too large.');
  }

  if (err instanceof AppError) {
    const error = { code: err.code, message: err.message };
    if (err.details !== undefined) error.details = err.details;
    return res.status(err.statusCode).json({ success: false, error });
  }

  // Unknown error: log a short message (never the request headers or env), hide details.
  console.error('[PortfolioGenie] Unexpected error:', err && err.message);
  if (process.env.NODE_ENV !== 'production' && err && err.stack) console.error(err.stack);

  return res.status(500).json({
    success: false,
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' },
  });
}

module.exports = { AppError, errorHandler };
