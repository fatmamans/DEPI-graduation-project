import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import { createRequire } from 'node:module';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { connectDB } from './config/db.js';
import { createCorsOrigin, getAllowedOrigins } from './config/corsOptions.js';
import { getTrustProxySetting } from './config/trustProxy.js';
import authRoutes from './routes/auth.routes.js';
import profileRoutes from './routes/profile.routes.js';
import portfolioRoutes from './routes/portfolio.routes.js';
import publicRoutes from './routes/public.routes.js';
import aiRoutes from './routes/ai.routes.js';
import catalogRoutes from './routes/catalog.routes.js';
import accountRoutes from './routes/account.routes.js';
import billingRoutes from './routes/billing.routes.js';
import { stripeWebhook } from './controllers/billing.controller.js';
import storageRoutes from './routes/storage.routes.js';
import { notFound, errorHandler } from './middleware/error.middleware.js';
import { requireAuth } from './middleware/auth.middleware.js';
const require = createRequire(import.meta.url);
const { createGithubRouter, createAiRouter } = require('./integrations/ai-github/index.cjs');

const app = express();
// Nginx is the single trusted reverse proxy in the bundled production stack.
// Keep the hop count configurable for other hosting topologies.
app.set('trust proxy', getTrustProxySetting());
app.use(helmet());
app.use(cors({ origin: createCorsOrigin(getAllowedOrigins()), credentials: true }));

// Allow public uploaded images to load from the frontend origin.
app.use('/api/storage/public', (_req, res, next) => {
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  next();
});// Stripe requires the untouched request bytes to verify webhook signatures.
app.post('/api/billing/webhook', express.raw({ type: 'application/json' }), stripeWebhook);
app.use(express.json({ limit: '5mb' }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: 'draft-7', legacyHeaders: false }));

// Separate, stricter limits protect password endpoints and paid AI provider calls.
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 12, standardHeaders: 'draft-7', legacyHeaders: false, message: { message: 'Too many authentication attempts. Please try again later.' } });
const aiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false, message: { message: 'AI request limit reached. Please try again later.' } });

app.get('/api/health', (_req, res) => {
  const databaseReady = mongoose.connection.readyState === 1;
  return res.status(databaseReady ? 200 : 503).json({
    ok: databaseReady,
    service: 'nurafolio-api',
    database: databaseReady ? 'connected' : 'unavailable',
  });
});
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/portfolios', portfolioRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/ai', aiLimiter, aiRoutes); // Existing portfolio generation + CV parsing
app.use('/api/ai', aiLimiter, requireAuth, createAiRouter()); // About Me + project-description writing tools
app.use('/api/github', requireAuth, createGithubRouter());
app.use('/api/catalog', catalogRoutes);
app.use('/api/account', accountRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/storage', storageRoutes);
app.use(notFound);
app.use(errorHandler);

const port = Number(process.env.PORT || 5000);
await connectDB();
const server = app.listen(port, () => console.log(`NuraFolio API running on http://localhost:${port}`));

async function shutdown(signal) {
  console.log(`${signal} received; shutting down NuraFolio API`);
  server.close(async () => {
    try {
      await mongoose.disconnect();
      process.exit(0);
    } catch (error) {
      console.error('Graceful shutdown failed:', error);
      process.exit(1);
    }
  });
}

process.once('SIGTERM', () => shutdown('SIGTERM'));
process.once('SIGINT', () => shutdown('SIGINT'));
