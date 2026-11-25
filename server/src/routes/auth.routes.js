import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.js';
import { verifyCsrf } from '../middleware/csrf.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';
import { validate, validateObjectIdParam } from '../middleware/validate.js';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from '../validators/auth.validator.js';

const router = Router();

router.post('/register', authRateLimiter, validate(registerSchema), authController.register);
router.post('/login', authRateLimiter, validate(loginSchema), authController.login);
router.post('/refresh', verifyCsrf, authController.refresh);
router.post('/logout', verifyCsrf, authController.logout);
router.post(
  '/forgot-password',
  authRateLimiter,
  validate(forgotPasswordSchema),
  authController.forgotPassword
);
router.post(
  '/reset-password',
  authRateLimiter,
  validate(resetPasswordSchema),
  authController.resetPassword
);
router.post('/verify-email', validate(verifyEmailSchema), authController.verifyEmail);

router.use(authenticate);

router.get('/me', authController.me);
router.post('/resend-verification', authController.resendVerification);
router.get('/sessions', authController.listSessions);
router.post('/sessions/revoke-all', verifyCsrf, authController.revokeAllSessions);
router.delete(
  '/sessions/:sessionId',
  verifyCsrf,
  validateObjectIdParam('sessionId'),
  authController.revokeSession
);

export default router;
