/**
 * GitHub routes. Exported as a factory so the main backend can mount it:
 *
 *   app.use("/api/github", createGithubRouter());
 */
const express = require('express');
const { asyncHandler } = require('../utils/asyncHandler.cjs');
const { errorHandler } = require('../utils/errors.cjs');
const controller = require('./github.controller.cjs');

function createGithubRouter() {
  const router = express.Router();

  router.get('/:username/repos', asyncHandler(controller.listUserRepositories));
  router.get('/:username/repos/:repo', asyncHandler(controller.getRepositoryDetails));

  // Keeps error responses in the standard format for this router's routes.
  router.use(errorHandler);

  return router;
}

module.exports = { createGithubRouter };
