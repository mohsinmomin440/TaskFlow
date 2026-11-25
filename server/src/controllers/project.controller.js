import * as projectService from '../services/project.service.js';
import { listWorkspaceActivities } from '../services/activity.service.js';
import { sendPaginated, sendSuccess } from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export const listProjects = asyncHandler(async (req, res) => {
  const { items, total } = await projectService.listProjects({
    workspaceId: req.workspaceId,
    ...req.query,
  });
  return sendPaginated(res, {
    message: 'Projects retrieved',
    items,
    page: req.query.page,
    limit: req.query.limit,
    total,
  });
});

export const createProject = asyncHandler(async (req, res) => {
  const project = await projectService.createProject({
    workspaceId: req.workspaceId,
    actor: req.user,
    data: req.body,
  });
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Project created successfully',
    data: project,
  });
});

export const getProject = asyncHandler(async (req, res) => {
  const [project, activities] = await Promise.all([
    projectService.getProjectById({
      workspaceId: req.workspaceId,
      projectId: req.params.id,
    }),
    listWorkspaceActivities({
      workspaceId: req.workspaceId,
      projectId: req.params.id,
      limit: 25,
    }),
  ]);
  return sendSuccess(res, {
    message: 'Project retrieved',
    data: { ...project, activities },
  });
});

export const updateProject = asyncHandler(async (req, res) => {
  const project = await projectService.updateProject({
    workspaceId: req.workspaceId,
    projectId: req.params.id,
    actor: req.user,
    workspaceRole: req.workspaceRole,
    data: req.body,
  });
  return sendSuccess(res, {
    message: 'Project updated successfully',
    data: project,
  });
});

export const deleteProject = asyncHandler(async (req, res) => {
  await projectService.deleteProject({
    workspaceId: req.workspaceId,
    projectId: req.params.id,
    actor: req.user,
    workspaceRole: req.workspaceRole,
  });
  return sendSuccess(res, {
    message: 'Project deleted successfully',
  });
});
