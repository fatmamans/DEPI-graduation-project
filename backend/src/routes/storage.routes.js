import { Router } from 'express';
import express from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { getPrivateCv, getPublicAsset, uploadFile } from '../controllers/storage.controller.js';
const router = Router();
router.get('/public/:id', getPublicAsset);
router.get('/cv/:id', requireAuth, getPrivateCv);
router.post('/upload', requireAuth, express.raw({ type: 'application/octet-stream', limit: '5mb' }), uploadFile);
export default router;
