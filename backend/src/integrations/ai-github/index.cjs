const { createGithubRouter } = require('./github/github.routes.cjs');
const { createAiRouter } = require('./ai/ai.routes.cjs');
module.exports = { createGithubRouter, createAiRouter };
