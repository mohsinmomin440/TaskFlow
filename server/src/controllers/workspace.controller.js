import * as workspaceService from '../services/workspace.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export const listWorkspaces = asyncHandler(async (req, res) => {
  const workspaces = await workspaceService.listUserWorkspaces(req.user._id);
  return sendSuccess(res, {
    message: 'Workspaces retrieved',
    data: workspaces,
  });
});

export const createWorkspace = asyncHandler(async (req, res) => {
  const workspace = await workspaceService.createWorkspace({
    userId: req.user._id,
    ...req.body,
  });
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Workspace created successfully',
    data: workspace,
  });
});

export const getWorkspace = asyncHandler(async (req, res) => {
  const workspace = await workspaceService.getWorkspaceDetails({
    workspace: req.workspace,
    workspaceRole: req.workspaceRole,
  });
  return sendSuccess(res, {
    message: 'Workspace retrieved',
    data: workspace,
  });
});

export const updateWorkspace = asyncHandler(async (req, res) => {
  const workspace = await workspaceService.updateWorkspace({
    workspace: req.workspace,
    actorId: req.user._id,
    data: req.body,
  });
  return sendSuccess(res, {
    message: 'Workspace updated successfully',
    data: workspace,
  });
});

export const deleteWorkspace = asyncHandler(async (req, res) => {
  await workspaceService.deleteWorkspace({
    workspace: req.workspace,
    actorId: req.user._id,
  });
  return sendSuccess(res, {
    message: 'Workspace deleted successfully',
  });
});

export const listMembers = asyncHandler(async (req, res) => {
  const members = await workspaceService.listWorkspaceMembers({
    workspaceId: req.workspaceId,
  });
  return sendSuccess(res, {
    message: 'Workspace members retrieved',
    data: members,
  });
});

export const updateMemberRole = asyncHandler(async (req, res) => {
  const member = await workspaceService.updateWorkspaceMemberRole({
    workspaceId: req.workspaceId,
    memberId: req.params.memberId,
    newRole: req.body.role,
    actorId: req.user._id,
  });
  return sendSuccess(res, {
    message: 'Member role updated',
    data: member,
  });
});

export const removeMember = asyncHandler(async (req, res) => {
  await workspaceService.removeWorkspaceMember({
    workspaceId: req.workspaceId,
    memberId: req.params.memberId,
    actorId: req.user._id,
    actorRole: req.workspaceRole,
  });
  return sendSuccess(res, {
    message: 'Member removed from workspace',
  });
});

export const createInvitation = asyncHandler(async (req, res) => {
  const invitation = await workspaceService.createWorkspaceInvitation({
    workspace: req.workspace,
    workspaceRole: req.workspaceRole,
    actor: req.user,
    ...req.body,
  });
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Invitation sent',
    data: invitation,
  });
});

export const listWorkspaceInvitations = asyncHandler(async (req, res) => {
  const invitations = await workspaceService.listWorkspaceInvitations({
    workspaceId: req.workspaceId,
  });
  return sendSuccess(res, {
    message: 'Workspace invitations retrieved',
    data: invitations,
  });
});

export const revokeWorkspaceInvitation = asyncHandler(async (req, res) => {
  const invitation = await workspaceService.revokeWorkspaceInvitation({
    workspaceId: req.workspaceId,
    invitationId: req.params.invitationId,
  });
  return sendSuccess(res, {
    message: 'Invitation revoked',
    data: invitation,
  });
});

export const listMyInvitations = asyncHandler(async (req, res) => {
  const invitations = await workspaceService.listUserInvitations({ email: req.user.email });
  return sendSuccess(res, {
    message: 'Pending invitations retrieved',
    data: invitations,
  });
});

export const acceptInvitation = asyncHandler(async (req, res) => {
  const result = await workspaceService.acceptWorkspaceInvitation({
    token: req.params.token,
    user: req.user,
  });
  return sendSuccess(res, {
    message: 'Invitation accepted',
    data: result,
  });
});

export const rejectInvitation = asyncHandler(async (req, res) => {
  const result = await workspaceService.rejectWorkspaceInvitation({
    token: req.params.token,
    user: req.user,
  });
  return sendSuccess(res, {
    message: 'Invitation rejected',
    data: result,
  });
});
