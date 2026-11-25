import { Router } from 'express';
import * as attachmentController from '../controllers/attachment.controller.js';
import { authenticate } from '../middleware/auth.js';
import { uploadSingleAttachment } from '../middleware/upload.js';
import { validateObjectIdParam } from '../middleware/validate.js';
import { requireWorkspace } from '../middleware/workspace.js';

const router = Router();

router.use(authenticate, requireWorkspace());

router.post('/', uploadSingleAttachment, attachmentController.uploadAttachment);
router.get('/:id', validateObjectIdParam('id'), attachmentController.downloadAttachment);
router.delete('/:id', validateObjectIdParam('id'), attachmentController.deleteAttachment);

export default router;
