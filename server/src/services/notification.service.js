import Notification from '../models/Notification.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { emitToUser } from '../sockets/index.js';
import { NOTIFICATION_TYPES } from '../constants/enums.js';

const PREFERENCE_BY_TYPE = {
  [NOTIFICATION_TYPES.TASK_ASSIGNED]: 'taskAssigned',
  [NOTIFICATION_TYPES.TASK_COMPLETED]: 'taskCompleted',
  [NOTIFICATION_TYPES.COMMENT_ADDED]: 'commentAdded',
  [NOTIFICATION_TYPES.TASK_DUE_SOON]: 'dueReminder',
  [NOTIFICATION_TYPES.TASK_OVERDUE]: 'overdueAlert',
  [NOTIFICATION_TYPES.WORKSPACE_INVITE]: 'workspaceInvite',
  [NOTIFICATION_TYPES.PROJECT_UPDATED]: 'projectUpdated',
};

export async function createNotification({
  workspaceId,
  recipientId,
  actorId = null,
  type,
  title,
  message,
  entityType = 'TASK',
  entityId = null,
  link = '',
  skipSelfCheck = false,
}) {
  if (!recipientId) return null;
  if (!skipSelfCheck && actorId && String(recipientId) === String(actorId)) {
    return null;
  }

  const recipient = await User.findById(recipientId).select('preferences.notifications').lean();
  if (!recipient) return null;

  const prefKey = PREFERENCE_BY_TYPE[type];
  if (prefKey && recipient.preferences?.notifications?.[prefKey] === false) {
    return null;
  }

  const created = await Notification.create({
    workspace: workspaceId,
    recipient: recipientId,
    actor: actorId,
    type,
    title,
    message,
    entityType,
    entityId,
    link,
  });

  const populated = await Notification.findById(created._id)
    .populate('actor', 'name email avatar')
    .lean();

  emitToUser(recipientId, 'notification:new', populated);
  return populated;
}

export async function listUserNotifications({
  userId,
  workspaceId,
  unreadOnly = false,
  page = 1,
  limit = 25,
}) {
  const filter = {
    recipient: userId,
    ...(workspaceId ? { workspace: workspaceId } : {}),
    ...(unreadOnly ? { isRead: false } : {}),
  };

  const skip = (page - 1) * limit;
  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('actor', 'name email avatar')
      .lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({
      recipient: userId,
      ...(workspaceId ? { workspace: workspaceId } : {}),
      isRead: false,
    }),
  ]);

  return { items, total, unreadCount };
}

export async function markNotificationRead({ userId, notificationId }) {
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, recipient: userId },
    { $set: { isRead: true, readAt: new Date() } },
    { new: true }
  )
    .populate('actor', 'name email avatar')
    .lean();

  if (!notification) {
    throw ApiError.notFound('Notification not found', 'NOTIFICATION_NOT_FOUND');
  }

  return notification;
}

export async function markAllNotificationsRead({ userId, workspaceId }) {
  const filter = {
    recipient: userId,
    isRead: false,
    ...(workspaceId ? { workspace: workspaceId } : {}),
  };

  const result = await Notification.updateMany(filter, {
    $set: { isRead: true, readAt: new Date() },
  });

  return { updatedCount: result.modifiedCount || 0 };
}
