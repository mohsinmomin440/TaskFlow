import { Router } from 'express';
import * as dashboardController from '../controllers/dashboard.controller.js';
import { authenticate } from '../middleware/auth.js';
import { requireWorkspace } from '../middleware/workspace.js';

const router = Router();

router.use(authenticate, requireWorkspace());

router.get('/summary', dashboardController.getSummary);
router.get('/activity', dashboardController.getActivity);

export default router;
