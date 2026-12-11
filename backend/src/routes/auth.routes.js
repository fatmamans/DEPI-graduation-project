import {Router} from 'express';
import {register,login,getMe,verifyEmail,resendVerification,requestPasswordReset,resetPassword,changePassword} from '../controllers/auth.controller.js';
import {requireAuth} from '../middleware/auth.middleware.js';
const router=Router();
router.post('/register',register);router.post('/login',login);router.get('/me',requireAuth,getMe);
router.get('/verify-email',verifyEmail);router.post('/resend-verification',resendVerification);
router.post('/forgot-password',requestPasswordReset);router.post('/reset-password',resetPassword);router.post('/change-password',requireAuth,changePassword);
export default router;
