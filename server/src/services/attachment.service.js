import { WORKSPACE_ROLES } from '../constants/enums.js';
import Attachment from '../models/Attachment.js';
import Task from '../models/Task.js';
import { emitToWorkspace } from '../sockets/index.js';
import ApiError from '../utils/ApiError.js';
import { deleteStoredFile, readStoredFile, saveUploadedBuffer } from '../utils/storage.js';
import { recordActivity } from './activity.service.js';

export async function uploadTaskAttachment({ workspaceId, taskId, actor, file }) {
  if (!file) {
    throw ApiError.badRequest('File upload is required', 'FILE_REQUIRED');
  }

  const task = await Task.findOne({ _id: taskId, workspace: workspaceId });
  if (!task) {
    throw ApiError.notFound('Task not found in this workspace', 'TASK_NOT_FOUND');
  }

  const stored = await saveUploadedBuffer({
    buffer: file.buffer,
    originalName: file.originalname,
  });

  const attachment = await Attachment.create({
    workspace: workspaceId,
    task: task._id,
    uploadedBy: actor._id,
    originalName: file.originalname,
    storedName: stored.storedName,
    mimeType: file.mimetype,
    size: file.size,
    storageDriver: stored.storageDriver,
    checksum: stored.checksum,
  });

  task.attachmentCount = await Attachment.countDocuments({
    workspace: workspaceId,
    task: task._id,
  });
  await task.save();

  await recordActivity({
    workspaceId,
    actorId: actor._id,
    action: 'ATTACHMENT_UPLOADED',
    entityType: 'ATTACHMENT',
    entityId: attachment._id,
    projectId: task.project,
    taskId: task._id,
    summary: `Attached "${file.originalname}" to "${task.title}"`,
  });

  const populated = await Attachment.findById(attachment._id)
    .populate('uploadedBy', 'name email avatar')
    .lean();

  const updatedTask = await Task.findById(task._id)
    .populate('project', 'name key color status')
    .populate('assignee', 'name email avatar jobTitle')
    .populate('creator', 'name email avatar')
    .lean();
  emitToWorkspace(workspaceId, 'task:updated', updatedTask);

  return populated;
}

export async function getAttachmentForDownload({ workspaceId, attachmentId }) {
  const attachment = await Attachment.findOne({ _id: attachmentId, workspace: workspaceId }).select(
    '+storedName'
  );
  if (!attachment) {
    throw ApiError.notFound('Attachment not found in this workspace', 'ATTACHMENT_NOT_FOUND');
  }

  const buffer = await readStoredFile({
    storedName: attachment.storedName,
    storageDriver: attachment.storageDriver,
  });

  return {
    attachment: attachment.toJSON(),
    buffer,
  };
}

export async function deleteTaskAttachment({ workspaceId, attachmentId, actor, workspaceRole }) {
  const attachment = await Attachment.findOne({ _id: attachmentId, workspace: workspaceId }).select(
    '+storedName'
  );
  if (!attachment) {
    throw ApiError.notFound('Attachment not found in this workspace', 'ATTACHMENT_NOT_FOUND');
  }

  const canDelete =
    workspaceRole === WORKSPACE_ROLES.OWNER ||
    workspaceRole === WORKSPACE_ROLES.ADMIN ||
    String(attachment.uploadedBy) === String(actor._id);

  if (!canDelete) {
    throw ApiError.forbidden(
      'You do not have permission to delete this attachment',
      'ROLE_FORBIDDEN'
    );
  }

  await Attachment.deleteOne({ _id: attachment._id, workspace: workspaceId });
  await deleteStoredFile({
    storedName: attachment.storedName,
    storageDriver: attachment.storageDriver,
  });

  const task = await Task.findOne({ _id: attachment.task, workspace: workspaceId });
  if (task) {
    task.attachmentCount = await Attachment.countDocuments({
      workspace: workspaceId,
      task: task._id,
    });
    await task.save();
    await recordActivity({
      workspaceId,
      actorId: actor._id,
      action: 'ATTACHMENT_DELETED',
      entityType: 'ATTACHMENT',
      entityId: attachment._id,
      projectId: task.project,
      taskId: task._id,
      summary: `Removed attachment "${attachment.originalName}"`,
    });
  }
}
