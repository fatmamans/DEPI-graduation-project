import { Router } from 'express';

import { requireAuth } from '../middleware/auth.middleware.js';

import {
  listPayments,
  createCheckout,
  createDemoCheckout,
} from '../controllers/billing.controller.js';

const router = Router();

router.use(requireAuth);

router.get('/payments', listPayments);

router.post('/checkout', createCheckout);

router.post('/demo-checkout', createDemoCheckout);

export default router;
