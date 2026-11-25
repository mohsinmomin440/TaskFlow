import { Router } from 'express';
import * as workspaceController from '../controllers/workspace.controller.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/', workspaceController.listMyInvitations);
router.post('/:token/accept', workspaceController.acceptInvitation);
router.post('/:token/reject', workspaceController.rejectInvitation);

export default router;
