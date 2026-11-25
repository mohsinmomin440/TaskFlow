import mongoose from 'mongoose';
import { TASK_PRIORITIES, TASK_STATUSES } from '../constants/enums.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import WorkspaceMember from '../models/WorkspaceMember.js';
import { toCsv } from '../utils/csv.js';

function buildMatch({ workspaceId, startDate, endDate, projectId }) {
  const match = {
    workspace: new mongoose.Types.ObjectId(workspaceId),
    isArchived: false,
  };

  if (projectId) {
    match.project = new mongoose.Types.ObjectId(projectId);
  }

  if (startDate || endDate) {
    match.createdAt = {};
    if (startDate) match.createdAt.$gte = startDate;
    if (endDate) match.createdAt.$lte = endDate;
  }

  return match;
}

export async function getAnalyticsOverview({ workspaceId, startDate, endDate, projectId }) {
  const match = buildMatch({ workspaceId, startDate, endDate, projectId });
  const now = new Date();

  const [statusAgg, priorityAgg, overdueCount] = await Promise.all([
    Task.aggregate([{ $match: match }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Task.aggregate([{ $match: match }, { $group: { _id: '$priority', count: { $sum: 1 } } }]),
    Task.countDocuments({
      ...match,
      status: { $ne: TASK_STATUSES.COMPLETED },
      dueDate: { $lt: now, $ne: null },
    }),
  ]);

  const statusMap = Object.fromEntries(statusAgg.map((s) => [s._id, s.count]));
  const totalTasks = Object.values(statusMap).reduce((sum, n) => sum + n, 0);
  const completedTasks = statusMap[TASK_STATUSES.COMPLETED] || 0;
  const pendingTasks = totalTasks - completedTasks;
  const completionPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const priorityMap = Object.fromEntries(priorityAgg.map((p) => [p._id, p.count]));

  return {
    totalTasks,
    completedTasks,
    pendingTasks,
    overdueTasks: overdueCount,
    completionPercentage,
    statusBreakdown: Object.values(TASK_STATUSES).map((status) => ({
      status,
      count: statusMap[status] || 0,
    })),
    priorityDistribution: Object.values(TASK_PRIORITIES).map((priority) => ({
      priority,
      count: priorityMap[priority] || 0,
    })),
  };
}

export async function getAnalyticsProductivity({ workspaceId, startDate, endDate, projectId }) {
  const now = new Date();
  const resolvedEnd = endDate || now;
  const resolvedStart = startDate || new Date(resolvedEnd.getTime() - 29 * 24 * 60 * 60 * 1000);

  const wsObjectId = new mongoose.Types.ObjectId(workspaceId);
  const baseFilter = {
    workspace: wsObjectId,
    isArchived: false,
    ...(projectId ? { project: new mongoose.Types.ObjectId(projectId) } : {}),
  };

  const [dailyCreated, dailyCompleted, monthlyCompleted, monthlyCreated] = await Promise.all([
    Task.aggregate([
      { $match: { ...baseFilter, createdAt: { $gte: resolvedStart, $lte: resolvedEnd } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Task.aggregate([
      {
        $match: {
          ...baseFilter,
          status: TASK_STATUSES.COMPLETED,
          completedAt: { $gte: resolvedStart, $lte: resolvedEnd },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Task.aggregate([
      {
        $match: {
          ...baseFilter,
          status: TASK_STATUSES.COMPLETED,
          completedAt: { $ne: null },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$completedAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]),
    Task.aggregate([
      { $match: baseFilter },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]),
  ]);

  const createdDayMap = new Map(dailyCreated.map((d) => [d._id, d.count]));
  const completedDayMap = new Map(dailyCompleted.map((d) => [d._id, d.count]));

  const daily = [];
  const cursor = new Date(resolvedStart);
  cursor.setUTCHours(0, 0, 0, 0);
  const stop = new Date(resolvedEnd);
  stop.setUTCHours(23, 59, 59, 999);

  while (cursor <= stop && daily.length < 90) {
    const key = cursor.toISOString().slice(0, 10);
    daily.push({
      date: key,
      created: createdDayMap.get(key) || 0,
      completed: completedDayMap.get(key) || 0,
    });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  const monthKeys = [
    ...new Set([...monthlyCreated.map((m) => m._id), ...monthlyCompleted.map((m) => m._id)]),
  ].sort();
  const createdMonthMap = new Map(monthlyCreated.map((m) => [m._id, m.count]));
  const completedMonthMap = new Map(monthlyCompleted.map((m) => [m._id, m.count]));
  const monthly = monthKeys.map((month) => ({
    month,
    created: createdMonthMap.get(month) || 0,
    completed: completedMonthMap.get(month) || 0,
  }));

  return { daily, monthly };
}

export async function getAnalyticsProjects({ workspaceId, startDate, endDate }) {
  const wsObjectId = new mongoose.Types.ObjectId(workspaceId);
  const now = new Date();
  const taskMatch = {
    workspace: wsObjectId,
    isArchived: false,
    project: { $ne: null },
  };
  if (startDate || endDate) {
    taskMatch.createdAt = {};
    if (startDate) taskMatch.createdAt.$gte = startDate;
    if (endDate) taskMatch.createdAt.$lte = endDate;
  }

  const [projects, stats] = await Promise.all([
    Project.find({ workspace: wsObjectId, isArchived: false }).lean(),
    Task.aggregate([
      { $match: taskMatch },
      {
        $group: {
          _id: '$project',
          totalTasks: { $sum: 1 },
          completedTasks: {
            $sum: { $cond: [{ $eq: ['$status', TASK_STATUSES.COMPLETED] }, 1, 0] },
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
    ]),
  ]);

  const statsMap = new Map(stats.map((s) => [String(s._id), s]));

  return projects.map((project) => {
    const s = statsMap.get(String(project._id)) || {
      totalTasks: 0,
      completedTasks: 0,
      overdueTasks: 0,
    };
    return {
      projectId: String(project._id),
      name: project.name,
      key: project.key,
      color: project.color || '#8B7CFF',
      status: project.status,
      totalTasks: s.totalTasks,
      completedTasks: s.completedTasks,
      pendingTasks: s.totalTasks - s.completedTasks,
      overdueTasks: s.overdueTasks,
      completionRate: s.totalTasks > 0 ? Math.round((s.completedTasks / s.totalTasks) * 100) : 0,
    };
  });
}

export async function getAnalyticsWorkload({ workspaceId, startDate, endDate, projectId }) {
  const wsObjectId = new mongoose.Types.ObjectId(workspaceId);
  const now = new Date();
  const match = buildMatch({ workspaceId, startDate, endDate, projectId });

  const [members, workload] = await Promise.all([
    WorkspaceMember.find({ workspace: wsObjectId })
      .populate('user', 'name email avatar jobTitle')
      .lean(),
    Task.aggregate([
      { $match: { ...match, assignee: { $ne: null } } },
      {
        $group: {
          _id: '$assignee',
          assignedTasks: { $sum: 1 },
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
    ]),
  ]);

  const workloadMap = new Map(workload.map((w) => [String(w._id), w]));

  return members
    .filter((m) => m.user)
    .map((member) => {
      const w = workloadMap.get(String(member.user._id)) || {
        assignedTasks: 0,
        completedTasks: 0,
        inProgressTasks: 0,
        overdueTasks: 0,
      };
      return {
        userId: String(member.user._id),
        name: member.user.name,
        email: member.user.email,
        avatar: member.user.avatar,
        role: member.role,
        assignedTasks: w.assignedTasks,
        completedTasks: w.completedTasks,
        inProgressTasks: w.inProgressTasks,
        pendingTasks: w.assignedTasks - w.completedTasks,
        overdueTasks: w.overdueTasks,
        completionRate:
          w.assignedTasks > 0 ? Math.round((w.completedTasks / w.assignedTasks) * 100) : 0,
      };
    });
}

export async function exportAnalyticsCsv({ workspaceId, startDate, endDate, projectId }) {
  const filter = {
    workspace: workspaceId,
    isArchived: false,
  };
  if (projectId) filter.project = projectId;
  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = startDate;
    if (endDate) filter.createdAt.$lte = endDate;
  }

  const tasks = await Task.find(filter)
    .sort({ createdAt: -1 })
    .populate('project', 'name key')
    .populate('assignee', 'name email')
    .populate('creator', 'name email')
    .lean();

  const headers = [
    { label: 'Task ID', value: (r) => String(r._id) },
    { label: 'Title', key: 'title' },
    { label: 'Status', key: 'status' },
    { label: 'Priority', key: 'priority' },
    { label: 'Project', value: (r) => r.project?.name || 'Unassigned' },
    { label: 'Assignee', value: (r) => r.assignee?.name || 'Unassigned' },
    { label: 'Creator', value: (r) => r.creator?.name || '' },
    {
      label: 'Due Date',
      value: (r) => (r.dueDate ? new Date(r.dueDate).toISOString().slice(0, 10) : ''),
    },
    {
      label: 'Completed At',
      value: (r) => (r.completedAt ? new Date(r.completedAt).toISOString().slice(0, 10) : ''),
    },
    { label: 'Created At', value: (r) => new Date(r.createdAt).toISOString().slice(0, 10) },
  ];

  return toCsv(headers, tasks);
}
