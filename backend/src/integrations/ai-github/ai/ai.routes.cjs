/**
 * AI routes. Exported as a factory so the main backend can mount it:
 *
 *   app.use("/api/ai", createAiRouter());
 */
const express = require('express');
const { asyncHandler } = require('../utils/asyncHandler.cjs');
const { errorHandler } = require('../utils/errors.cjs');
const controller = require('./ai.controller.cjs');

function createAiRouter() {
  const router = express.Router();

  // Parses JSON bodies (small limit on purpose). If the main app already
  // parsed the body with express.json(), this step is simply skipped.
  router.use(express.json({ limit: '50kb' }));

  router.post('/about-me', asyncHandler(controller.createAboutMe));
  router.post('/project-description', asyncHandler(controller.createProjectDescription));

  router.use(errorHandler);

  return router;
}

module.exports = { createAiRouter };
