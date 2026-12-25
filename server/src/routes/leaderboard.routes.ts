import { Router } from 'express';
import { getGlobalLeaderboard, getScoreProgression } from '../controllers/leaderboard.controller';

const router = Router();

router.get('/', getGlobalLeaderboard);
router.get('/progression', getScoreProgression);

export default router;
