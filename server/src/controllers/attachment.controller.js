import * as attachmentService from '../services/attachment.service.js';
import ApiError from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import mongoose from 'mongoose';

export const uploadAttachment = asyncHandler(async (req, res) => {
  const taskId = req.body?.taskId || req.query?.taskId;
  if (!taskId || !mongoose.Types.ObjectId.isValid(taskId)) {
    throw ApiError.badRequest('Valid taskId is required', 'INVALID_ID');
  }

  const attachment = await attachmentService.uploadTaskAttachment({
    workspaceId: req.workspaceId,
    taskId,
    actor: req.user,
    file: req.file,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Attachment uploaded successfully',
    data: attachment,
  });
});

export const downloadAttachment = asyncHandler(async (req, res) => {
  const { attachment, buffer } = await attachmentService.getAttachmentForDownload({
    workspaceId: req.workspaceId,
    attachmentId: req.params.id,
  });

  const safeName = attachment.originalName.replace(/["\\\r\n]/g, '_');
  res.setHeader('Content-Type', attachment.mimeType || 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Length', String(buffer.length));
  return res.status(200).send(buffer);
});

export const deleteAttachment = asyncHandler(async (req, res) => {
  await attachmentService.deleteTaskAttachment({
    workspaceId: req.workspaceId,
    attachmentId: req.params.id,
    actor: req.user,
    workspaceRole: req.workspaceRole,
  });
  return sendSuccess(res, {
    message: 'Attachment deleted successfully',
  });
});
