import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { listPayments, createCheckout } from '../controllers/billing.controller.js';
const router = Router();
router.use(requireAuth);
router.get('/payments', listPayments);
router.post('/checkout', createCheckout);
export default router;
