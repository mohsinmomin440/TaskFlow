import { Router } from 'express';
import * as calendarController from '../controllers/calendar.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { requireWorkspace } from '../middleware/workspace.js';
import { calendarQuerySchema } from '../validators/analytics.validator.js';

const router = Router();

router.use(authenticate, requireWorkspace());

router.get('/events', validate(calendarQuerySchema), calendarController.getEvents);

export default router;
