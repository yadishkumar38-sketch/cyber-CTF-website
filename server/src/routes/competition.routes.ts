import { Router } from 'express';
import {
  getCompetitions,
  getCompetitionDetails,
  registerForCompetition,
  getCompetitionScoreboard
} from '../controllers/competition.controller';
import { optionalAuth, requireAuth } from '../middleware/auth';

const router = Router();

router.get('/', optionalAuth, getCompetitions);
router.get('/:idOrSlug', optionalAuth, getCompetitionDetails);
router.post('/:idOrSlug/register', requireAuth, registerForCompetition);
router.get('/:idOrSlug/scoreboard', optionalAuth, getCompetitionScoreboard);

export default router;
