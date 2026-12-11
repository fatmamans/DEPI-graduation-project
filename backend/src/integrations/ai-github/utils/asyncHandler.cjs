/**
 * Wraps an async controller so rejected promises are passed to Express's
 * error handling (works on Express 4 and 5). Without this, a thrown error
 * inside an async function would not reach `errorHandler` on Express 4.
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = { asyncHandler };
