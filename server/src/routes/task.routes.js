import { Router } from 'express';
import * as taskController from '../controllers/task.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate, validateObjectIdParam } from '../middleware/validate.js';
import { requireWorkspace } from '../middleware/workspace.js';
import {
  bulkTaskSchema,
  createCommentSchema,
  createSubtaskSchema,
  createTaskSchema,
  listTasksSchema,
  updateSubtaskSchema,
  updateTaskSchema,
  updateTaskStatusSchema,
} from '../validators/task.validator.js';

const router = Router();

router.use(authenticate, requireWorkspace());

router.get('/', validate(listTasksSchema), taskController.listTasks);
router.post('/', validate(createTaskSchema), taskController.createTask);
router.patch('/bulk', validate(bulkTaskSchema), taskController.bulkUpdateTasks);

router.get('/:id', validateObjectIdParam('id'), taskController.getTask);
router.patch(
  '/:id',
  validateObjectIdParam('id'),
  validate(updateTaskSchema),
  taskController.updateTask
);
router.delete('/:id', validateObjectIdParam('id'), taskController.deleteTask);

router.post('/:id/duplicate', validateObjectIdParam('id'), taskController.duplicateTask);
router.patch(
  '/:id/status',
  validateObjectIdParam('id'),
  validate(updateTaskStatusSchema),
  taskController.updateTaskStatus
);

router.post(
  '/:id/subtasks',
  validateObjectIdParam('id'),
  validate(createSubtaskSchema),
  taskController.addSubtask
);
router.patch(
  '/:id/subtasks/:subtaskId',
  validateObjectIdParam('id'),
  validateObjectIdParam('subtaskId'),
  validate(updateSubtaskSchema),
  taskController.updateSubtask
);
router.delete(
  '/:id/subtasks/:subtaskId',
  validateObjectIdParam('id'),
  validateObjectIdParam('subtaskId'),
  taskController.deleteSubtask
);

router.get('/:id/comments', validateObjectIdParam('id'), taskController.listComments);
router.post(
  '/:id/comments',
  validateObjectIdParam('id'),
  validate(createCommentSchema),
  taskController.createComment
);

export default router;
