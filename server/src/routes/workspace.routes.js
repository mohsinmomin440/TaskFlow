import { Router } from 'express';
import { WORKSPACE_ROLES } from '../constants/enums.js';
import * as workspaceController from '../controllers/workspace.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate, validateObjectIdParam } from '../middleware/validate.js';
import { requireWorkspace, requireWorkspaceRole } from '../middleware/workspace.js';
import {
  createInvitationSchema,
  createWorkspaceSchema,
  updateMemberRoleSchema,
  updateWorkspaceSchema,
} from '../validators/workspace.validator.js';

const router = Router();

router.use(authenticate);

router.get('/', workspaceController.listWorkspaces);
router.post('/', validate(createWorkspaceSchema), workspaceController.createWorkspace);

router.get(
  '/:id',
  validateObjectIdParam('id'),
  requireWorkspace({ paramKey: 'id' }),
  workspaceController.getWorkspace
);

router.patch(
  '/:id',
  validateObjectIdParam('id'),
  requireWorkspace({ paramKey: 'id' }),
  requireWorkspaceRole(WORKSPACE_ROLES.OWNER, WORKSPACE_ROLES.ADMIN),
  validate(updateWorkspaceSchema),
  workspaceController.updateWorkspace
);

router.delete(
  '/:id',
  validateObjectIdParam('id'),
  requireWorkspace({ paramKey: 'id' }),
  requireWorkspaceRole(WORKSPACE_ROLES.OWNER),
  workspaceController.deleteWorkspace
);

router.get(
  '/:id/members',
  validateObjectIdParam('id'),
  requireWorkspace({ paramKey: 'id' }),
  workspaceController.listMembers
);

router.patch(
  '/:id/members/:memberId',
  validateObjectIdParam('id'),
  validateObjectIdParam('memberId'),
  requireWorkspace({ paramKey: 'id' }),
  requireWorkspaceRole(WORKSPACE_ROLES.OWNER),
  validate(updateMemberRoleSchema),
  workspaceController.updateMemberRole
);

router.delete(
  '/:id/members/:memberId',
  validateObjectIdParam('id'),
  validateObjectIdParam('memberId'),
  requireWorkspace({ paramKey: 'id' }),
  workspaceController.removeMember
);

router.post(
  '/:id/invitations',
  validateObjectIdParam('id'),
  requireWorkspace({ paramKey: 'id' }),
  validate(createInvitationSchema),
  workspaceController.createInvitation
);

router.get(
  '/:id/invitations',
  validateObjectIdParam('id'),
  requireWorkspace({ paramKey: 'id' }),
  requireWorkspaceRole(WORKSPACE_ROLES.OWNER, WORKSPACE_ROLES.ADMIN),
  workspaceController.listWorkspaceInvitations
);

router.delete(
  '/:id/invitations/:invitationId',
  validateObjectIdParam('id'),
  validateObjectIdParam('invitationId'),
  requireWorkspace({ paramKey: 'id' }),
  requireWorkspaceRole(WORKSPACE_ROLES.OWNER, WORKSPACE_ROLES.ADMIN),
  workspaceController.revokeWorkspaceInvitation
);

export default router;
