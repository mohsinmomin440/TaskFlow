import mongoose from 'mongoose';
import { runInTransaction } from '../config/db.js';
import {
  NOTIFICATION_TYPES,
  PROJECT_STATUSES,
  TASK_STATUSES,
  WORKSPACE_ROLES,
} from '../constants/enums.js';
import Attachment from '../models/Attachment.js';
import Comment from '../models/Comment.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import WorkspaceMember from '../models/WorkspaceMember.js';
import { emitToWorkspace } from '../sockets/index.js';
import ApiError from '../utils/ApiError.js';
import { deleteStoredFile } from '../utils/storage.js';
import { escapeRegex } from '../utils/strings.js';
import { recordActivity } from './activity.service.js';
import { createNotification } from './notification.service.js';

async function validateWorkspaceMembers(workspaceId, userIds) {
  if (!userIds?.length) return [];
  const uniqueIds = [...new Set(userIds.map(String))];
  const members = await WorkspaceMember.find({
    workspace: workspaceId,
    user: { $in: uniqueIds },
  }).select('user');

  if (members.length !== uniqueIds.length) {
    throw ApiError.badRequest(
      'All project members must belong to the active workspace',
      'INVALID_PROJECT_MEMBERS'
    );
  }
  return uniqueIds;
}

async function attachProjectProgress(workspaceId, projects) {
  if (!projects.length) return [];
  const projectIds = projects.map((p) => p._id);
  const now = new Date();

  const stats = await Task.aggregate([
    {
      $match: {
        workspace: new mongoose.Types.ObjectId(workspaceId),
        project: { $in: projectIds },
        isArchived: false,
      },
    },
    {
      $group: {
        _id: '$project',
        totalTasks: { $sum: 1 },
        completedTasks: {
          $sum: { $cond: [{ $eq: ['$status', TASK_STATUSES.COMPLETED] }, 1, 0] },
        },
        inProgressTasks: {
          $sum: { $cond: [{ $eq: ['$status', TASK_STATUSES.IN_PROGRESS] }, 1, 0] },
        },
        overdueTasks: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $ne: ['$status', TASK_STATUSES.COMPLETED] },
                  { $ne: ['$dueDate', null] },
                  { $lt: ['$dueDate', now] },
                ],
              },
              1,
              0,
            ],
          },
        },
      },
    },
  ]);

  const statsMap = new Map(stats.map((s) => [String(s._id), s]));

  return projects.map((project) => {
    const s = statsMap.get(String(project._id)) || {
      totalTasks: 0,
      completedTasks: 0,
      inProgressTasks: 0,
      overdueTasks: 0,
    };
    const progress = s.totalTasks > 0 ? Math.round((s.completedTasks / s.totalTasks) * 100) : 0;
    return {
      ...project,
      stats: {
        totalTasks: s.totalTasks,
        completedTasks: s.completedTasks,
        inProgressTasks: s.inProgressTasks,
        overdueTasks: s.overdueTasks,
        progress,
      },
    };
  });
}

export async function listProjects({
  workspaceId,
  status,
  archived = false,
  search,
  page = 1,
  limit = 20,
}) {
  const filter = {
    workspace: workspaceId,
    isArchived: Boolean(archived),
  };

  if (status) {
    filter.status = status;
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: regex }, { description: regex }, { key: regex }];
  }

  const skip = (page - 1) * limit;

  const [projects, total] = await Promise.all([
    Project.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('owner', 'name email avatar')
      .populate('members', 'name email avatar jobTitle')
      .lean(),
    Project.countDocuments(filter),
  ]);

  const enriched = await attachProjectProgress(workspaceId, projects);
  return { items: enriched, total };
}

export async function createProject({ workspaceId, actor, data }) {
  const memberIds = await validateWorkspaceMembers(workspaceId, data.members || []);
  const allMembers = [...new Set([String(actor._id), ...memberIds])];
  const derivedKey =
    data.key ||
    data.name
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, 4)
      .toUpperCase() ||
    'PRJ';

  const project = await Project.create({
    workspace: workspaceId,
    name: data.name,
    key: derivedKey,
    description: data.description || '',
    status: data.status || PROJECT_STATUSES.ACTIVE,
    color: data.color || '#8B7CFF',
    owner: actor._id,
    members: allMembers,
    startDate: data.startDate ?? null,
    dueDate: data.dueDate ?? null,
  });

  await recordActivity({
    workspaceId,
    actorId: actor._id,
    action: 'PROJECT_CREATED',
    entityType: 'PROJECT',
    entityId: project._id,
    projectId: project._id,
    summary: `Created project "${project.name}"`,
  });

  await Promise.all(
    allMembers
      .filter((id) => id !== String(actor._id))
      .map((recipientId) =>
        createNotification({
          workspaceId,
          recipientId,
          actorId: actor._id,
          type: NOTIFICATION_TYPES.PROJECT_UPDATED,
          title: `Added to project ${project.name}`,
          message: `${actor.name} added you to project "${project.name}"`,
          entityType: 'PROJECT',
          entityId: project._id,
          link: `/projects/${project._id}`,
        })
      )
  );

  const populated = await Project.findById(project._id)
    .populate('owner', 'name email avatar')
    .populate('members', 'name email avatar jobTitle')
    .lean();

  const [enriched] = await attachProjectProgress(workspaceId, [populated]);
  emitToWorkspace(workspaceId, 'project:updated', { action: 'created', project: enriched });
  return enriched;
}

export async function getProjectById({ workspaceId, projectId }) {
  const project = await Project.findOne({ _id: projectId, workspace: workspaceId })
    .populate('owner', 'name email avatar jobTitle')
    .populate('members', 'name email avatar jobTitle')
    .lean();

  if (!project) {
    throw ApiError.notFound('Project not found in this workspace', 'PROJECT_NOT_FOUND');
  }

  const [enriched] = await attachProjectProgress(workspaceId, [project]);
  return enriched;
}

export async function updateProject({ workspaceId, projectId, actor, workspaceRole, data }) {
  const project = await Project.findOne({ _id: projectId, workspace: workspaceId });
  if (!project) {
    throw ApiError.notFound('Project not found in this workspace', 'PROJECT_NOT_FOUND');
  }

  const isAuthorized =
    workspaceRole === WORKSPACE_ROLES.OWNER ||
    workspaceRole === WORKSPACE_ROLES.ADMIN ||
    String(project.owner) === String(actor._id) ||
    project.members.some((m) => String(m) === String(actor._id));

  if (!isAuthorized) {
    throw ApiError.forbidden('You do not have permission to update this project', 'ROLE_FORBIDDEN');
  }

  if (data.members !== undefined) {
    const validated = await validateWorkspaceMembers(workspaceId, data.members);
    project.members = [...new Set([String(project.owner), ...validated])];
  }

  if (data.name !== undefined) project.name = data.name;
  if (data.key !== undefined) project.key = data.key.toUpperCase();
  if (data.description !== undefined) project.description = data.description;
  if (data.status !== undefined) {
    project.status = data.status;
    if (data.status === PROJECT_STATUSES.ARCHIVED && data.isArchived === undefined) {
      project.isArchived = true;
      project.archivedAt = new Date();
    }
  }
  if (data.color !== undefined) project.color = data.color;
  if (data.startDate !== undefined) project.startDate = data.startDate;
  if (data.dueDate !== undefined) project.dueDate = data.dueDate;

  if (data.isArchived !== undefined) {
    project.isArchived = data.isArchived;
    project.archivedAt = data.isArchived ? new Date() : null;
    if (!data.isArchived && project.status === PROJECT_STATUSES.ARCHIVED) {
      project.status = PROJECT_STATUSES.ACTIVE;
    } else if (data.isArchived) {
      project.status = PROJECT_STATUSES.ARCHIVED;
    }
  }

  await project.save();

  await recordActivity({
    workspaceId,
    actorId: actor._id,
    action:
      data.isArchived === true
        ? 'PROJECT_ARCHIVED'
        : data.isArchived === false
          ? 'PROJECT_RESTORED'
          : 'PROJECT_UPDATED',
    entityType: 'PROJECT',
    entityId: project._id,
    projectId: project._id,
    summary:
      data.isArchived === true
        ? `Archived project "${project.name}"`
        : data.isArchived === false
          ? `Restored project "${project.name}"`
          : `Updated project "${project.name}"`,
  });

  await Promise.all(
    project.members
      .filter((id) => String(id) !== String(actor._id))
      .map((recipientId) =>
        createNotification({
          workspaceId,
          recipientId,
          actorId: actor._id,
          type: NOTIFICATION_TYPES.PROJECT_UPDATED,
          title: `Project updated: ${project.name}`,
          message: `${actor.name} updated "${project.name}"`,
          entityType: 'PROJECT',
          entityId: project._id,
          link: `/projects/${project._id}`,
        })
      )
  );

  const populated = await Project.findById(project._id)
    .populate('owner', 'name email avatar')
    .populate('members', 'name email avatar jobTitle')
    .lean();

  const [enriched] = await attachProjectProgress(workspaceId, [populated]);
  emitToWorkspace(workspaceId, 'project:updated', { action: 'updated', project: enriched });
  return enriched;
}

export async function deleteProject({ workspaceId, projectId, actor, workspaceRole }) {
  const project = await Project.findOne({ _id: projectId, workspace: workspaceId });
  if (!project) {
    throw ApiError.notFound('Project not found in this workspace', 'PROJECT_NOT_FOUND');
  }

  const canDelete =
    workspaceRole === WORKSPACE_ROLES.OWNER ||
    workspaceRole === WORKSPACE_ROLES.ADMIN ||
    String(project.owner) === String(actor._id);

  if (!canDelete) {
    throw ApiError.forbidden(
      'Only workspace admins, owners, or project owner can delete a project',
      'ROLE_FORBIDDEN'
    );
  }

  const projectTasks = await Task.find({ workspace: workspaceId, project: projectId })
    .select('_id')
    .lean();
  const taskIds = projectTasks.map((t) => t._id);
  const attachments = taskIds.length
    ? await Attachment.find({ workspace: workspaceId, task: { $in: taskIds } })
        .select('+storedName')
        .lean()
    : [];

  await runInTransaction(async (session) => {
    const opts = session ? { session } : {};
    if (taskIds.length) {
      await Comment.deleteMany({ workspace: workspaceId, task: { $in: taskIds } }, opts);
      await Attachment.deleteMany({ workspace: workspaceId, task: { $in: taskIds } }, opts);
      await Task.deleteMany({ workspace: workspaceId, _id: { $in: taskIds } }, opts);
    }
    await Project.deleteOne({ _id: projectId, workspace: workspaceId }, opts);
    await recordActivity(
      {
        workspaceId,
        actorId: actor._id,
        action: 'PROJECT_DELETED',
        entityType: 'PROJECT',
        entityId: project._id,
        summary: `Deleted project "${project.name}"`,
      },
      session
    );
  });

  await Promise.allSettled(
    attachments.map((att) =>
      deleteStoredFile({ storedName: att.storedName, storageDriver: att.storageDriver })
    )
  );

  emitToWorkspace(workspaceId, 'project:updated', {
    action: 'deleted',
    projectId: String(project._id),
  });
}
