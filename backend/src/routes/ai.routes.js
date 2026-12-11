import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { generate, parseCv } from '../controllers/ai.controller.js';
const router = Router();
router.use(requireAuth);
router.post('/generate', generate);
router.post('/parse-cv', parseCv);
export default router;
