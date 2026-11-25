import { Router } from 'express';
import * as analyticsController from '../controllers/analytics.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { requireWorkspace } from '../middleware/workspace.js';
import { analyticsQuerySchema } from '../validators/analytics.validator.js';

const router = Router();

router.use(authenticate, requireWorkspace());

router.get('/overview', validate(analyticsQuerySchema), analyticsController.getOverview);
router.get('/productivity', validate(analyticsQuerySchema), analyticsController.getProductivity);
router.get('/projects', validate(analyticsQuerySchema), analyticsController.getProjects);
router.get('/workload', validate(analyticsQuerySchema), analyticsController.getWorkload);
router.get('/export', validate(analyticsQuerySchema), analyticsController.exportCsv);

export default router;
