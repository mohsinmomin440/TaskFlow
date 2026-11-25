import { Router } from 'express';
import * as projectController from '../controllers/project.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate, validateObjectIdParam } from '../middleware/validate.js';
import { requireWorkspace } from '../middleware/workspace.js';
import {
  createProjectSchema,
  listProjectsSchema,
  updateProjectSchema,
} from '../validators/project.validator.js';

const router = Router();

router.use(authenticate, requireWorkspace());

router.get('/', validate(listProjectsSchema), projectController.listProjects);
router.post('/', validate(createProjectSchema), projectController.createProject);
router.get('/:id', validateObjectIdParam('id'), projectController.getProject);
router.patch(
  '/:id',
  validateObjectIdParam('id'),
  validate(updateProjectSchema),
  projectController.updateProject
);
router.delete('/:id', validateObjectIdParam('id'), projectController.deleteProject);

export default router;
