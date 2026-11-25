import env from '../config/env.js';
import { logger } from '../config/logger.js';
import { NOTIFICATION_TYPES, TASK_STATUSES } from '../constants/enums.js';
import Task from '../models/Task.js';
import { createNotification } from '../services/notification.service.js';

let reminderTimer = null;

export async function runReminderSweep(now = new Date()) {
  const maxWindowMs = 168 * 60 * 60 * 1000;
  const upcomingCutoff = new Date(now.getTime() + maxWindowMs);

  const [dueSoonCandidates, overdueTasks] = await Promise.all([
    Task.find({
      isArchived: false,
      status: { $ne: TASK_STATUSES.COMPLETED },
      'reminder.enabled': true,
      'reminder.dueReminderSentAt': null,
      dueDate: { $gt: now, $lte: upcomingCutoff },
    }).limit(100),
    Task.find({
      isArchived: false,
      status: { $ne: TASK_STATUSES.COMPLETED },
      'reminder.enabled': true,
      'reminder.overdueAlertSentAt': null,
      dueDate: { $lt: now, $ne: null },
    }).limit(100),
  ]);

  let dueRemindersSent = 0;
  let overdueAlertsSent = 0;

  for (const task of dueSoonCandidates) {
    const hoursBefore = task.reminder?.hoursBefore || 24;
    const thresholdMs = hoursBefore * 60 * 60 * 1000;
    if (task.dueDate.getTime() - now.getTime() <= thresholdMs) {
      const recipientId = task.assignee || task.creator;
      await createNotification({
        workspaceId: task.workspace,
        recipientId,
        type: NOTIFICATION_TYPES.TASK_DUE_SOON,
        title: `Due soon: ${task.title}`,
        message: `"${task.title}" is due within ${hoursBefore} hours`,
        entityType: 'TASK',
        entityId: task._id,
        link: `/tasks/${task._id}`,
        skipSelfCheck: true,
      });
      task.reminder.dueReminderSentAt = now;
      await task.save();
      dueRemindersSent += 1;
    }
  }

  for (const task of overdueTasks) {
    const recipientId = task.assignee || task.creator;
    await createNotification({
      workspaceId: task.workspace,
      recipientId,
      type: NOTIFICATION_TYPES.TASK_OVERDUE,
      title: `Overdue: ${task.title}`,
      message: `"${task.title}" has passed its due date`,
      entityType: 'TASK',
      entityId: task._id,
      link: `/tasks/${task._id}`,
      skipSelfCheck: true,
    });
    task.reminder.overdueAlertSentAt = now;
    await task.save();
    overdueAlertsSent += 1;
  }

  return { dueRemindersSent, overdueAlertsSent };
}

export function startReminderJob() {
  if (!env.ENABLE_JOBS || reminderTimer) {
    return;
  }
  reminderTimer = setInterval(() => {
    runReminderSweep().catch((err) => {
      logger.error({ err }, 'Reminder sweep failed');
    });
  }, env.REMINDER_CRON_INTERVAL_MS);
  if (typeof reminderTimer.unref === 'function') {
    reminderTimer.unref();
  }
  logger.info({ intervalMs: env.REMINDER_CRON_INTERVAL_MS }, 'Started due-date reminder job');
}

export function stopReminderJob() {
  if (reminderTimer) {
    clearInterval(reminderTimer);
    reminderTimer = null;
  }
}
