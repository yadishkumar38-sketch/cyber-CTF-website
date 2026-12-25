import { Router } from 'express';
import {
  register,
  login,
  logout,
  getMe,
  updateProfile,
  devVerifyEmail,
  requestPasswordReset,
  resetPassword
} from '../controllers/auth.controller';
import { requireAuth } from '../middleware/auth';
import { authLimiter } from '../middleware/rateLimiter';

const router = Router();

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/logout', logout);
router.get('/me', requireAuth, getMe);
router.patch('/profile', requireAuth, updateProfile);
router.post('/verify-email', requireAuth, devVerifyEmail);
router.post('/forgot-password', authLimiter, requestPasswordReset);
router.post('/reset-password', authLimiter, resetPassword);

export default router;
