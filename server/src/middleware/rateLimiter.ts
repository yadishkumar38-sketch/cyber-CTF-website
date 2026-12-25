import rateLimit from 'express-rate-limit';

// Strict rate limiter for flag submissions: max 12 submissions per minute
export const flagSubmissionLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 12,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many flag submissions. Rate limit reached. Wait 60 seconds before retrying.'
  }
});

// Auth endpoints rate limiter: max 15 requests per 5 minutes
export const authLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again later.'
  }
});
