import * as notificationService from '../services/notification.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const workspaceId = req.headers['x-workspace-id'] || req.query.workspaceId || null;
  const { items, total, unreadCount } = await notificationService.listUserNotifications({
    userId: req.user._id,
    workspaceId,
    ...req.query,
  });

  const totalPages = Math.max(1, Math.ceil(total / req.query.limit));
  return sendSuccess(res, {
    message: 'Notifications retrieved',
    data: items,
    meta: {
      page: req.query.page,
      limit: req.query.limit,
      total,
      totalPages,
      unreadCount,
    },
  });
});

export const markRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markNotificationRead({
    userId: req.user._id,
    notificationId: req.params.id,
  });
  return sendSuccess(res, {
    message: 'Notification marked as read',
    data: notification,
  });
});

export const markAllRead = asyncHandler(async (req, res) => {
  const workspaceId = req.headers['x-workspace-id'] || req.query.workspaceId || null;
  const result = await notificationService.markAllNotificationsRead({
    userId: req.user._id,
    workspaceId,
  });
  return sendSuccess(res, {
    message: 'All notifications marked as read',
    data: result,
  });
});
