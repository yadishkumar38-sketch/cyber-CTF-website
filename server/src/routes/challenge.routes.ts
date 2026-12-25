import { Router } from 'express';
import {
  getChallenges,
  getChallengeDetails,
  submitFlag,
  unlockHint
} from '../controllers/challenge.controller';
import { requireAuth, optionalAuth } from '../middleware/auth';
import { flagSubmissionLimiter } from '../middleware/rateLimiter';

const router = Router();

router.get('/', optionalAuth, getChallenges);
router.get('/:idOrSlug', optionalAuth, getChallengeDetails);
router.post('/submit', requireAuth, flagSubmissionLimiter, submitFlag);
router.post('/unlock-hint', requireAuth, unlockHint);

export default router;
