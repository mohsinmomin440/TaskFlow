import * as taskService from '../services/task.service.js';
import { sendPaginated, sendSuccess } from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export const listTasks = asyncHandler(async (req, res) => {
  const { items, total } = await taskService.listTasks({
    workspaceId: req.workspaceId,
    userId: req.user._id,
    query: req.query,
  });
  return sendPaginated(res, {
    message: 'Tasks retrieved',
    items,
    page: req.query.page,
    limit: req.query.limit,
    total,
  });
});

export const createTask = asyncHandler(async (req, res) => {
  const task = await taskService.createTask({
    workspaceId: req.workspaceId,
    actor: req.user,
    data: req.body,
  });
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Task created successfully',
    data: task,
  });
});

export const getTask = asyncHandler(async (req, res) => {
  const task = await taskService.getTaskById({
    workspaceId: req.workspaceId,
    taskId: req.params.id,
  });
  return sendSuccess(res, {
    message: 'Task retrieved',
    data: task,
  });
});

export const updateTask = asyncHandler(async (req, res) => {
  const task = await taskService.updateTask({
    workspaceId: req.workspaceId,
    taskId: req.params.id,
    actor: req.user,
    data: req.body,
  });
  return sendSuccess(res, {
    message: 'Task updated successfully',
    data: task,
  });
});

export const updateTaskStatus = asyncHandler(async (req, res) => {
  const task = await taskService.updateTaskStatus({
    workspaceId: req.workspaceId,
    taskId: req.params.id,
    actor: req.user,
    ...req.body,
  });
  return sendSuccess(res, {
    message: 'Task status updated',
    data: task,
  });
});

export const duplicateTask = asyncHandler(async (req, res) => {
  const task = await taskService.duplicateTask({
    workspaceId: req.workspaceId,
    taskId: req.params.id,
    actor: req.user,
  });
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Task duplicated successfully',
    data: task,
  });
});

export const bulkUpdateTasks = asyncHandler(async (req, res) => {
  const result = await taskService.bulkUpdateTasks({
    workspaceId: req.workspaceId,
    actor: req.user,
    workspaceRole: req.workspaceRole,
    data: req.body,
  });
  return sendSuccess(res, {
    message: 'Bulk task action completed',
    data: result,
  });
});

export const deleteTask = asyncHandler(async (req, res) => {
  await taskService.deleteTask({
    workspaceId: req.workspaceId,
    taskId: req.params.id,
    actor: req.user,
    workspaceRole: req.workspaceRole,
  });
  return sendSuccess(res, {
    message: 'Task deleted successfully',
  });
});

export const addSubtask = asyncHandler(async (req, res) => {
  const task = await taskService.addSubtask({
    workspaceId: req.workspaceId,
    taskId: req.params.id,
    actor: req.user,
    title: req.body.title,
  });
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Subtask added',
    data: task,
  });
});

export const updateSubtask = asyncHandler(async (req, res) => {
  const task = await taskService.updateSubtask({
    workspaceId: req.workspaceId,
    taskId: req.params.id,
    subtaskId: req.params.subtaskId,
    actor: req.user,
    data: req.body,
  });
  return sendSuccess(res, {
    message: 'Subtask updated',
    data: task,
  });
});

export const deleteSubtask = asyncHandler(async (req, res) => {
  const task = await taskService.deleteSubtask({
    workspaceId: req.workspaceId,
    taskId: req.params.id,
    subtaskId: req.params.subtaskId,
    actor: req.user,
  });
  return sendSuccess(res, {
    message: 'Subtask removed',
    data: task,
  });
});

export const listComments = asyncHandler(async (req, res) => {
  const comments = await taskService.listTaskComments({
    workspaceId: req.workspaceId,
    taskId: req.params.id,
  });
  return sendSuccess(res, {
    message: 'Comments retrieved',
    data: comments,
  });
});

export const createComment = asyncHandler(async (req, res) => {
  const comment = await taskService.createTaskComment({
    workspaceId: req.workspaceId,
    taskId: req.params.id,
    actor: req.user,
    data: req.body,
  });
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Comment added',
    data: comment,
  });
});
