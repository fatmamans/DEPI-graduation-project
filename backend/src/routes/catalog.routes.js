import { Router } from 'express';
import { getTemplates, getPlans, getMyPlan } from '../controllers/catalog.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
const router = Router();
router.get('/templates', getTemplates);
router.get('/plans', getPlans);
router.get('/me', requireAuth, getMyPlan);
export default router;
