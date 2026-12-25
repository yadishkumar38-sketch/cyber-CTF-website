import { Router } from 'express';
import { getLandingStats, getPublicSettings } from '../controllers/stats.controller';

const router = Router();

router.get('/landing', getLandingStats);
router.get('/settings', getPublicSettings);

export default router;
