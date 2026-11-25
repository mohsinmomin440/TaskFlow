import mongoose from 'mongoose';
import { runInTransaction } from '../config/db.js';
import { NOTIFICATION_TYPES, TASK_STATUSES, WORKSPACE_ROLES } from '../constants/enums.js';
import Attachment from '../models/Attachment.js';
import Comment from '../models/Comment.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import WorkspaceMember from '../models/WorkspaceMember.js';
import { emitToWorkspace } from '../sockets/index.js';
import ApiError from '../utils/ApiError.js';
import { deleteStoredFile } from '../utils/storage.js';
import { escapeRegex } from '../utils/strings.js';
import { listWorkspaceActivities, recordActivity } from './activity.service.js';
import { createNotification } from './notification.service.js';

function computeNextRecurrenceDate(baseDate, frequency, interval = 1) {
  const d = baseDate ? new Date(baseDate) : new Date();
  if (frequency === 'DAILY') {
    d.setUTCDate(d.getUTCDate() + interval);
  } else if (frequency === 'WEEKLY') {
    d.setUTCDate(d.getUTCDate() + interval * 7);
  } else if (frequency === 'MONTHLY') {
    d.setUTCMonth(d.getUTCMonth() + interval);
  }
  return d;
}

async function verifyProjectInWorkspace(workspaceId, projectId) {
  if (!projectId) return null;
  const project = await Project.findOne({ _id: projectId, workspace: workspaceId });
  if (!project) {
    throw ApiError.badRequest('Project does not exist in this workspace', 'INVALID_PROJECT');
  }
  return project;
}

async function verifyAssigneeInWorkspace(workspaceId, assigneeId) {
  if (!assigneeId) return null;
  const member = await WorkspaceMember.exists({ workspace: workspaceId, user: assigneeId });
  if (!member) {
    throw ApiError.badRequest('Assignee is not a member of this workspace', 'INVALID_ASSIGNEE');
  }
  return assigneeId;
}

async function populateTaskById(taskId) {
  return Task.findById(taskId)
    .populate('project', 'name key color status')
    .populate('assignee', 'name email avatar jobTitle')
    .populate('creator', 'name email avatar')
    .lean();
}

async function maybeSpawnRecurringTask({ task, actorId }) {
  if (
    task.status !== TASK_STATUSES.COMPLETED ||
    !task.recurrence?.enabled ||
    task.recurrence.frequency === 'NONE' ||
    task.recurrence.nextSpawnedTaskId
  ) {
    return null;
  }

  const nextDue = task.dueDate
    ? computeNextRecurrenceDate(task.dueDate, task.recurrence.frequency, task.recurrence.interval)
    : computeNextRecurrenceDate(new Date(), task.recurrence.frequency, task.recurrence.interval);

  const nextStart = task.startDate
    ? computeNextRecurrenceDate(task.startDate, task.recurrence.frequency, task.recurrence.interval)
    : null;

  const spawned = await Task.create({
    workspace: task.workspace,
    project: task.project,
    title: task.title,
    description: task.description,
    status: TASK_STATUSES.TODO,
    priority: task.priority,
    position: 0,
    startDate: nextStart,
    dueDate: nextDue,
    assignee: task.assignee,
    creator: actorId,
    tags: task.tags,
    subtasks: (task.subtasks || []).map((st, idx) => ({
      title: st.title,
      completed: false,
      completedAt: null,
      order: st.order ?? idx,
    })),
    checklist: (task.checklist || []).map((item) => ({
      label: item.label,
      checked: false,
    })),
    recurrence: {
      enabled: true,
      frequency: task.recurrence.frequency,
      interval: task.recurrence.interval,
      nextSpawnedTaskId: null,
    },
    reminder: {
      enabled: task.reminder?.enabled ?? true,
      hoursBefore: task.reminder?.hoursBefore ?? 24,
    },
  });

  task.recurrence.nextSpawnedTaskId = spawned._id;
  await task.save();

  const populatedSpawned = await populateTaskById(spawned._id);
  emitToWorkspace(task.workspace, 'task:created', populatedSpawned);
  return populatedSpawned;
}

export async function listTasks({ workspaceId, userId, query }) {
  const filter = {
    workspace: workspaceId,
    isArchived: Boolean(query.archived),
  };

  if (query.projectId) filter.project = query.projectId;
  if (query.status) filter.status = query.status;
  if (query.priority) filter.priority = query.priority;
  if (query.tag) filter.tags = query.tag;

  if (query.assignee === 'me') {
    filter.assignee = userId;
  } else if (query.assignee === 'unassigned') {
    filter.assignee = null;
  } else if (query.assignee) {
    filter.assignee = query.assignee;
  }

  if (query.overdue) {
    filter.status = { $ne: TASK_STATUSES.COMPLETED };
    filter.dueDate = { $lt: new Date(), $ne: null };
  } else if (query.dueFrom || query.dueTo) {
    filter.dueDate = {};
    if (query.dueFrom) filter.dueDate.$gte = query.dueFrom;
    if (query.dueTo) filter.dueDate.$lte = query.dueTo;
  }

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { tags: regex }];
  }

  const sortField = query.sortBy || 'createdAt';
  const sortDirection = query.sortOrder === 'asc' ? 1 : -1;
  const sort = { [sortField]: sortDirection, _id: -1 };
  const skip = (query.page - 1) * query.limit;

  const [items, total] = await Promise.all([
    Task.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(query.limit)
      .populate('project', 'name key color status')
      .populate('assignee', 'name email avatar jobTitle')
      .populate('creator', 'name email avatar')
      .lean(),
    Task.countDocuments(filter),
  ]);

  return { items, total };
}

export async function createTask({ workspaceId, actor, data }) {
  await Promise.all([
    verifyProjectInWorkspace(workspaceId, data.project),
    verifyAssigneeInWorkspace(workspaceId, data.assignee),
  ]);

  let position = data.position;
  if (position === undefined) {
    const maxPosTask = await Task.findOne({
      workspace: workspaceId,
      status: data.status || TASK_STATUSES.TODO,
      isArchived: false,
    })
      .sort({ position: -1 })
      .select('position')
      .lean();
    position = (maxPosTask?.position ?? -1) + 1;
  }

  const isCompleted = data.status === TASK_STATUSES.COMPLETED;

  const task = await Task.create({
    workspace: workspaceId,
    project: data.project || null,
    title: data.title,
    description: data.description || '',
    status: data.status || TASK_STATUSES.TODO,
    priority: data.priority || 'MEDIUM',
    position,
    startDate: data.startDate ?? null,
    dueDate: data.dueDate ?? null,
    completedAt: isCompleted ? new Date() : null,
    assignee: data.assignee || null,
    creator: actor._id,
    tags: data.tags || [],
    subtasks: (data.subtasks || []).map((st, idx) => ({
      title: st.title,
      completed: Boolean(st.completed),
      completedAt: st.completed ? new Date() : null,
      order: st.order ?? idx,
    })),
    checklist: data.checklist || [],
    recurrence: data.recurrence || { enabled: false, frequency: 'NONE', interval: 1 },
    reminder: data.reminder || { enabled: true, hoursBefore: 24 },
  });

  await recordActivity({
    workspaceId,
    actorId: actor._id,
    action: 'TASK_CREATED',
    entityType: 'TASK',
    entityId: task._id,
    projectId: task.project,
    taskId: task._id,
    summary: `Created task "${task.title}"`,
  });

  const populated = await populateTaskById(task._id);
  emitToWorkspace(workspaceId, 'task:created', populated);

  if (task.assignee && String(task.assignee) !== String(actor._id)) {
    await createNotification({
      workspaceId,
      recipientId: task.assignee,
      actorId: actor._id,
      type: NOTIFICATION_TYPES.TASK_ASSIGNED,
      title: `Assigned: ${task.title}`,
      message: `${actor.name} assigned you to "${task.title}"`,
      entityType: 'TASK',
      entityId: task._id,
      link: `/tasks/${task._id}`,
    });
    emitToWorkspace(workspaceId, 'task:assigned', {
      taskId: String(task._id),
      assigneeId: String(task.assignee),
      task: populated,
    });
  }

  return populated;
}

export async function getTaskById({ workspaceId, taskId }) {
  const task = await Task.findOne({ _id: taskId, workspace: workspaceId })
    .populate('project', 'name key color status')
    .populate('assignee', 'name email avatar jobTitle')
    .populate('creator', 'name email avatar')
    .lean();

  if (!task) {
    throw ApiError.notFound('Task not found in this workspace', 'TASK_NOT_FOUND');
  }

  const [attachments, activities, comments] = await Promise.all([
    Attachment.find({ workspace: workspaceId, task: task._id })
      .populate('uploadedBy', 'name email avatar')
      .sort({ createdAt: -1 })
      .lean(),
    listWorkspaceActivities({ workspaceId, taskId: task._id, limit: 30 }),
    Comment.find({ workspace: workspaceId, task: task._id })
      .populate('author', 'name email avatar jobTitle')
      .sort({ createdAt: 1 })
      .lean(),
  ]);

  return {
    ...task,
    attachments,
    activities,
    comments,
  };
}

export async function updateTask({ workspaceId, taskId, actor, data }) {
  const task = await Task.findOne({ _id: taskId, workspace: workspaceId });
  if (!task) {
    throw ApiError.notFound('Task not found in this workspace', 'TASK_NOT_FOUND');
  }

  if (data.project !== undefined) {
    await verifyProjectInWorkspace(workspaceId, data.project);
    task.project = data.project;
  }
  if (data.assignee !== undefined) {
    await verifyAssigneeInWorkspace(workspaceId, data.assignee);
  }

  const previousStatus = task.status;
  const previousAssignee = task.assignee ? String(task.assignee) : null;

  if (data.title !== undefined) task.title = data.title;
  if (data.description !== undefined) task.description = data.description;
  if (data.priority !== undefined) task.priority = data.priority;
  if (data.assignee !== undefined) task.assignee = data.assignee;
  if (data.startDate !== undefined) task.startDate = data.startDate;
  if (data.dueDate !== undefined) {
    task.dueDate = data.dueDate;
    task.reminder.dueReminderSentAt = null;
    task.reminder.overdueAlertSentAt = null;
  }
  if (data.tags !== undefined) task.tags = data.tags;
  if (data.checklist !== undefined) task.checklist = data.checklist;
  if (data.recurrence !== undefined) {
    task.recurrence = {
      ...(task.recurrence?.toObject ? task.recurrence.toObject() : task.recurrence),
      ...data.recurrence,
    };
  }
  if (data.reminder !== undefined) {
    task.reminder = {
      ...(task.reminder?.toObject ? task.reminder.toObject() : task.reminder),
      ...data.reminder,
    };
  }
  if (data.position !== undefined) task.position = data.position;

  if (data.status !== undefined) {
    task.status = data.status;
    if (data.status === TASK_STATUSES.COMPLETED && previousStatus !== TASK_STATUSES.COMPLETED) {
      task.completedAt = new Date();
    } else if (data.status !== TASK_STATUSES.COMPLETED) {
      task.completedAt = null;
    }
  }

  if (data.isArchived !== undefined) {
    task.isArchived = data.isArchived;
    task.archivedAt = data.isArchived ? new Date() : null;
  }

  await task.save();

  await recordActivity({
    workspaceId,
    actorId: actor._id,
    action:
      data.isArchived === true
        ? 'TASK_ARCHIVED'
        : data.isArchived === false
          ? 'TASK_RESTORED'
          : data.status && data.status !== previousStatus
            ? 'TASK_STATUS_CHANGED'
            : 'TASK_UPDATED',
    entityType: 'TASK',
    entityId: task._id,
    projectId: task.project,
    taskId: task._id,
    summary:
      data.isArchived === true
        ? `Archived task "${task.title}"`
        : data.isArchived === false
          ? `Restored task "${task.title}"`
          : data.status && data.status !== previousStatus
            ? `Moved "${task.title}" from ${previousStatus} to ${data.status}`
            : `Updated task "${task.title}"`,
  });

  const populated = await populateTaskById(task._id);
  emitToWorkspace(workspaceId, 'task:updated', populated);

  if (data.status && data.status !== previousStatus) {
    emitToWorkspace(workspaceId, 'task:statusChanged', {
      taskId: String(task._id),
      previousStatus,
      status: task.status,
      position: task.position,
      task: populated,
    });

    if (task.status === TASK_STATUSES.COMPLETED) {
      await maybeSpawnRecurringTask({ task, actorId: actor._id });
      if (task.creator && String(task.creator) !== String(actor._id)) {
        await createNotification({
          workspaceId,
          recipientId: task.creator,
          actorId: actor._id,
          type: NOTIFICATION_TYPES.TASK_COMPLETED,
          title: `Completed: ${task.title}`,
          message: `${actor.name} completed "${task.title}"`,
          entityType: 'TASK',
          entityId: task._id,
          link: `/tasks/${task._id}`,
        });
      }
    }
  }

  const nextAssignee = task.assignee ? String(task.assignee) : null;
  if (nextAssignee && nextAssignee !== previousAssignee && nextAssignee !== String(actor._id)) {
    await createNotification({
      workspaceId,
      recipientId: nextAssignee,
      actorId: actor._id,
      type: NOTIFICATION_TYPES.TASK_ASSIGNED,
      title: `Assigned: ${task.title}`,
      message: `${actor.name} assigned you to "${task.title}"`,
      entityType: 'TASK',
      entityId: task._id,
      link: `/tasks/${task._id}`,
    });
    emitToWorkspace(workspaceId, 'task:assigned', {
      taskId: String(task._id),
      assigneeId: nextAssignee,
      task: populated,
    });
  }

  return populated;
}

export async function updateTaskStatus({ workspaceId, taskId, actor, status, position }) {
  return updateTask({
    workspaceId,
    taskId,
    actor,
    data: {
      status,
      ...(position !== undefined ? { position } : {}),
    },
  });
}

export async function duplicateTask({ workspaceId, taskId, actor }) {
  const source = await Task.findOne({ _id: taskId, workspace: workspaceId }).lean();
  if (!source) {
    throw ApiError.notFound('Task not found in this workspace', 'TASK_NOT_FOUND');
  }

  const duplicate = await Task.create({
    workspace: workspaceId,
    project: source.project,
    title: `${source.title} (Copy)`.slice(0, 200),
    description: source.description,
    status: TASK_STATUSES.TODO,
    priority: source.priority,
    position: source.position + 1,
    startDate: source.startDate,
    dueDate: source.dueDate,
    assignee: source.assignee,
    creator: actor._id,
    tags: source.tags,
    subtasks: (source.subtasks || []).map((st, idx) => ({
      title: st.title,
      completed: false,
      completedAt: null,
      order: st.order ?? idx,
    })),
    checklist: (source.checklist || []).map((item) => ({
      label: item.label,
      checked: false,
    })),
    recurrence: { enabled: false, frequency: 'NONE', interval: 1 },
    reminder: source.reminder,
  });

  await recordActivity({
    workspaceId,
    actorId: actor._id,
    action: 'TASK_CREATED',
    entityType: 'TASK',
    entityId: duplicate._id,
    projectId: duplicate.project,
    taskId: duplicate._id,
    summary: `Duplicated task "${source.title}"`,
  });

  const populated = await populateTaskById(duplicate._id);
  emitToWorkspace(workspaceId, 'task:created', populated);
  return populated;
}

export async function bulkUpdateTasks({ workspaceId, actor, workspaceRole, data }) {
  const { taskIds, action, status, priority } = data;
  const tasks = await Task.find({ _id: { $in: taskIds }, workspace: workspaceId });
  if (!tasks.length) {
    throw ApiError.notFound('No matching tasks found in this workspace', 'TASKS_NOT_FOUND');
  }

  if (action === 'UPDATE_STATUS') {
    if (!status)
      throw ApiError.badRequest('Status is required for bulk status update', 'STATUS_REQUIRED');
    const now = new Date();
    await Task.updateMany(
      { _id: { $in: tasks.map((t) => t._id) }, workspace: workspaceId },
      {
        $set: {
          status,
          completedAt: status === TASK_STATUSES.COMPLETED ? now : null,
        },
      }
    );
  } else if (action === 'UPDATE_PRIORITY') {
    if (!priority) {
      throw ApiError.badRequest(
        'Priority is required for bulk priority update',
        'PRIORITY_REQUIRED'
      );
    }
    await Task.updateMany(
      { _id: { $in: tasks.map((t) => t._id) }, workspace: workspaceId },
      { $set: { priority } }
    );
  } else if (action === 'ARCHIVE') {
    await Task.updateMany(
      { _id: { $in: tasks.map((t) => t._id) }, workspace: workspaceId },
      { $set: { isArchived: true, archivedAt: new Date() } }
    );
  } else if (action === 'RESTORE') {
    await Task.updateMany(
      { _id: { $in: tasks.map((t) => t._id) }, workspace: workspaceId },
      { $set: { isArchived: false, archivedAt: null } }
    );
  } else if (action === 'DELETE') {
    if (workspaceRole === WORKSPACE_ROLES.MEMBER) {
      const unauthorized = tasks.some((t) => String(t.creator) !== String(actor._id));
      if (unauthorized) {
        throw ApiError.forbidden(
          'Members can only bulk delete tasks they created',
          'ROLE_FORBIDDEN'
        );
      }
    }
    const targetIds = tasks.map((t) => t._id);
    const attachments = await Attachment.find({ workspace: workspaceId, task: { $in: targetIds } })
      .select('+storedName')
      .lean();
    await Promise.all([
      Comment.deleteMany({ workspace: workspaceId, task: { $in: targetIds } }),
      Attachment.deleteMany({ workspace: workspaceId, task: { $in: targetIds } }),
      Task.deleteMany({ workspace: workspaceId, _id: { $in: targetIds } }),
    ]);
    await Promise.allSettled(
      attachments.map((att) =>
        deleteStoredFile({ storedName: att.storedName, storageDriver: att.storageDriver })
      )
    );
    targetIds.forEach((id) => emitToWorkspace(workspaceId, 'task:deleted', { taskId: String(id) }));
    return { affectedCount: targetIds.length };
  }

  await recordActivity({
    workspaceId,
    actorId: actor._id,
    action: `TASK_BULK_${action}`,
    entityType: 'TASK',
    summary: `Applied bulk action ${action} to ${tasks.length} task(s)`,
  });

  const updated = await Task.find({ _id: { $in: tasks.map((t) => t._id) }, workspace: workspaceId })
    .populate('project', 'name key color status')
    .populate('assignee', 'name email avatar jobTitle')
    .populate('creator', 'name email avatar')
    .lean();

  updated.forEach((t) => emitToWorkspace(workspaceId, 'task:updated', t));
  return { affectedCount: updated.length, tasks: updated };
}

export async function deleteTask({ workspaceId, taskId, actor, workspaceRole }) {
  const task = await Task.findOne({ _id: taskId, workspace: workspaceId });
  if (!task) {
    throw ApiError.notFound('Task not found in this workspace', 'TASK_NOT_FOUND');
  }

  const canDelete =
    workspaceRole === WORKSPACE_ROLES.OWNER ||
    workspaceRole === WORKSPACE_ROLES.ADMIN ||
    String(task.creator) === String(actor._id);

  if (!canDelete) {
    throw ApiError.forbidden('You do not have permission to delete this task', 'ROLE_FORBIDDEN');
  }

  const attachments = await Attachment.find({ workspace: workspaceId, task: task._id })
    .select('+storedName')
    .lean();

  await runInTransaction(async (session) => {
    const opts = session ? { session } : {};
    await Comment.deleteMany({ workspace: workspaceId, task: task._id }, opts);
    await Attachment.deleteMany({ workspace: workspaceId, task: task._id }, opts);
    await Task.deleteOne({ _id: task._id, workspace: workspaceId }, opts);
    await recordActivity(
      {
        workspaceId,
        actorId: actor._id,
        action: 'TASK_DELETED',
        entityType: 'TASK',
        entityId: task._id,
        projectId: task.project,
        summary: `Deleted task "${task.title}"`,
      },
      session
    );
  });

  await Promise.allSettled(
    attachments.map((att) =>
      deleteStoredFile({ storedName: att.storedName, storageDriver: att.storageDriver })
    )
  );

  emitToWorkspace(workspaceId, 'task:deleted', { taskId: String(task._id) });
}

export async function addSubtask({ workspaceId, taskId, actor, title }) {
  const task = await Task.findOne({ _id: taskId, workspace: workspaceId });
  if (!task) {
    throw ApiError.notFound('Task not found in this workspace', 'TASK_NOT_FOUND');
  }

  task.subtasks.push({
    title,
    completed: false,
    completedAt: null,
    order: task.subtasks.length,
  });
  await task.save();

  await recordActivity({
    workspaceId,
    actorId: actor._id,
    action: 'SUBTASK_ADDED',
    entityType: 'TASK',
    entityId: task._id,
    projectId: task.project,
    taskId: task._id,
    summary: `Added subtask "${title}" to "${task.title}"`,
  });

  const populated = await populateTaskById(task._id);
  emitToWorkspace(workspaceId, 'task:updated', populated);
  return populated;
}

export async function updateSubtask({ workspaceId, taskId, subtaskId, actor, data }) {
  if (!mongoose.Types.ObjectId.isValid(subtaskId)) {
    throw ApiError.badRequest('Invalid subtask identifier', 'INVALID_ID');
  }

  const task = await Task.findOne({ _id: taskId, workspace: workspaceId });
  if (!task) {
    throw ApiError.notFound('Task not found in this workspace', 'TASK_NOT_FOUND');
  }

  const subtask = task.subtasks.id(subtaskId);
  if (!subtask) {
    throw ApiError.notFound('Subtask not found', 'SUBTASK_NOT_FOUND');
  }

  if (data.title !== undefined) subtask.title = data.title;
  if (data.order !== undefined) subtask.order = data.order;
  if (data.completed !== undefined) {
    subtask.completed = data.completed;
    subtask.completedAt = data.completed ? new Date() : null;
  }

  await task.save();

  await recordActivity({
    workspaceId,
    actorId: actor._id,
    action: 'SUBTASK_UPDATED',
    entityType: 'TASK',
    entityId: task._id,
    projectId: task.project,
    taskId: task._id,
    summary: `${subtask.completed ? 'Completed' : 'Updated'} subtask "${subtask.title}"`,
  });

  const populated = await populateTaskById(task._id);
  emitToWorkspace(workspaceId, 'task:updated', populated);
  return populated;
}

export async function deleteSubtask({ workspaceId, taskId, subtaskId, actor }) {
  if (!mongoose.Types.ObjectId.isValid(subtaskId)) {
    throw ApiError.badRequest('Invalid subtask identifier', 'INVALID_ID');
  }

  const task = await Task.findOne({ _id: taskId, workspace: workspaceId });
  if (!task) {
    throw ApiError.notFound('Task not found in this workspace', 'TASK_NOT_FOUND');
  }

  const subtask = task.subtasks.id(subtaskId);
  if (!subtask) {
    throw ApiError.notFound('Subtask not found', 'SUBTASK_NOT_FOUND');
  }

  const removedTitle = subtask.title;
  subtask.deleteOne();
  await task.save();

  await recordActivity({
    workspaceId,
    actorId: actor._id,
    action: 'SUBTASK_DELETED',
    entityType: 'TASK',
    entityId: task._id,
    projectId: task.project,
    taskId: task._id,
    summary: `Removed subtask "${removedTitle}"`,
  });

  const populated = await populateTaskById(task._id);
  emitToWorkspace(workspaceId, 'task:updated', populated);
  return populated;
}

export async function listTaskComments({ workspaceId, taskId }) {
  const taskExists = await Task.exists({ _id: taskId, workspace: workspaceId });
  if (!taskExists) {
    throw ApiError.notFound('Task not found in this workspace', 'TASK_NOT_FOUND');
  }

  return Comment.find({ workspace: workspaceId, task: taskId })
    .populate('author', 'name email avatar jobTitle')
    .sort({ createdAt: 1 })
    .lean();
}

export async function createTaskComment({ workspaceId, taskId, actor, data }) {
  const task = await Task.findOne({ _id: taskId, workspace: workspaceId });
  if (!task) {
    throw ApiError.notFound('Task not found in this workspace', 'TASK_NOT_FOUND');
  }

  let parentComment = null;
  if (data.parentComment) {
    parentComment = await Comment.findOne({
      _id: data.parentComment,
      workspace: workspaceId,
      task: task._id,
    });
    if (!parentComment) {
      throw ApiError.badRequest('Parent comment not found on this task', 'INVALID_PARENT_COMMENT');
    }
  }

  const comment = await Comment.create({
    workspace: workspaceId,
    task: task._id,
    author: actor._id,
    parentComment: parentComment?._id || null,
    body: data.body,
  });

  task.commentCount = await Comment.countDocuments({ workspace: workspaceId, task: task._id });
  await task.save();

  await recordActivity({
    workspaceId,
    actorId: actor._id,
    action: 'COMMENT_CREATED',
    entityType: 'COMMENT',
    entityId: comment._id,
    projectId: task.project,
    taskId: task._id,
    summary: `${actor.name} commented on "${task.title}"`,
  });

  const recipients = new Set(
    [task.assignee, task.creator, parentComment?.author]
      .filter(Boolean)
      .map(String)
      .filter((id) => id !== String(actor._id))
  );

  await Promise.all(
    [...recipients].map((recipientId) =>
      createNotification({
        workspaceId,
        recipientId,
        actorId: actor._id,
        type: NOTIFICATION_TYPES.COMMENT_ADDED,
        title: `New comment on ${task.title}`,
        message: `${actor.name}: ${data.body.slice(0, 120)}`,
        entityType: 'COMMENT',
        entityId: comment._id,
        link: `/tasks/${task._id}`,
      })
    )
  );

  const populated = await Comment.findById(comment._id)
    .populate('author', 'name email avatar jobTitle')
    .lean();

  emitToWorkspace(workspaceId, 'comment:created', {
    taskId: String(task._id),
    comment: populated,
  });

  return populated;
}
