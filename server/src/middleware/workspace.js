import mongoose from 'mongoose';
import Workspace from '../models/Workspace.js';
import WorkspaceMember from '../models/WorkspaceMember.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * Resolves the target workspace and verifies server-side membership.
 * Never leaks whether a workspace ID exists to non-members (prevents enumeration).
 */
export function requireWorkspace({ paramKey = null, allowArchived = false } = {}) {
  return asyncHandler(async (req, _res, next) => {
    const candidateId =
      (paramKey ? req.params?.[paramKey] : null) ||
      req.headers['x-workspace-id'] ||
      req.query?.workspaceId ||
      req.body?.workspaceId ||
      req.user?.activeWorkspace;

    if (!candidateId) {
      throw ApiError.badRequest('Workspace context is required', 'WORKSPACE_REQUIRED');
    }

    const workspaceId = String(candidateId);
    if (!mongoose.Types.ObjectId.isValid(workspaceId)) {
      throw ApiError.badRequest('Invalid workspace identifier', 'INVALID_ID');
    }

    const [workspace, membership] = await Promise.all([
      Workspace.findById(workspaceId),
      WorkspaceMember.findOne({ workspace: workspaceId, user: req.user._id }),
    ]);

    // Return uniform 403 for missing or unauthorized workspaces to prevent enumeration
    if (!workspace || !membership) {
      throw ApiError.forbidden('You do not have access to this workspace', 'WORKSPACE_FORBIDDEN');
    }

    if (workspace.isArchived && !allowArchived) {
      throw ApiError.forbidden('This workspace has been archived', 'WORKSPACE_ARCHIVED');
    }

    req.workspace = workspace;
    req.workspaceMember = membership;
    req.workspaceRole = membership.role;
    req.workspaceId = workspace._id;
    next();
  });
}

export function requireWorkspaceRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.workspaceRole || !allowedRoles.includes(req.workspaceRole)) {
      return next(
        ApiError.forbidden(
          `This action requires one of the following workspace roles: ${allowedRoles.join(', ')}`,
          'ROLE_FORBIDDEN'
        )
      );
    }
    return next();
  };
}
