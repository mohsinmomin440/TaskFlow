import { Router } from 'express';
import * as notificationController from '../controllers/notification.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate, validateObjectIdParam } from '../middleware/validate.js';
import { notificationsQuerySchema } from '../validators/analytics.validator.js';

const router = Router();

router.use(authenticate);

router.get('/', validate(notificationsQuerySchema), notificationController.listNotifications);
router.patch('/read-all', notificationController.markAllRead);
router.patch('/:id/read', validateObjectIdParam('id'), notificationController.markRead);

export default router;
