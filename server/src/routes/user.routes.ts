import { Router } from 'express';
import { getUserProfile, getPlayerDashboard } from '../controllers/user.controller';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.get('/dashboard', requireAuth, getPlayerDashboard);
router.get('/profile/:username', getUserProfile);

export default router;
