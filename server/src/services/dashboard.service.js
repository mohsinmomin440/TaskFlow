import mongoose from 'mongoose';
import { PROJECT_STATUSES, TASK_PRIORITIES, TASK_STATUSES } from '../constants/enums.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import { listWorkspaceActivities } from './activity.service.js';

export async function getDashboardSummary({ workspaceId, userId }) {
  const wsObjectId = new mongoose.Types.ObjectId(workspaceId);
  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setUTCHours(0, 0, 0, 0);
  const endOfToday = new Date(now);
  endOfToday.setUTCHours(23, 59, 59, 999);

  const sevenDaysAgo = new Date(startOfToday);
  sevenDaysAgo.setUTCDate(sevenDaysAgo.getUTCDate() - 6);

  const nextSevenDays = new Date(endOfToday);
  nextSevenDays.setUTCDate(nextSevenDays.getUTCDate() + 7);

  const baseMatch = { workspace: wsObjectId, isArchived: false };

  const [
    statusCounts,
    priorityCounts,
    overdueCount,
    todayCount,
    myPendingCount,
    activeProjectsCount,
    weeklyCreated,
    weeklyCompleted,
    upcomingDeadlines,
    myTasks,
    projectStatsRaw,
  ] = await Promise.all([
    Task.aggregate([{ $match: baseMatch }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Task.aggregate([{ $match: baseMatch }, { $group: { _id: '$priority', count: { $sum: 1 } } }]),
    Task.countDocuments({
      ...baseMatch,
      status: { $ne: TASK_STATUSES.COMPLETED },
      dueDate: { $lt: now, $ne: null },
    }),
    Task.countDocuments({
      ...baseMatch,
      dueDate: { $gte: startOfToday, $lte: endOfToday },
    }),
    Task.countDocuments({
      ...baseMatch,
      assignee: userId,
      status: { $ne: TASK_STATUSES.COMPLETED },
    }),
    Project.countDocuments({
      workspace: wsObjectId,
      isArchived: false,
      status: { $in: [PROJECT_STATUSES.ACTIVE, PROJECT_STATUSES.PLANNING] },
    }),
    Task.aggregate([
      { $match: { ...baseMatch, createdAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
    ]),
    Task.aggregate([
      {
        $match: {
          ...baseMatch,
          status: TASK_STATUSES.COMPLETED,
          completedAt: { $gte: sevenDaysAgo },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt' } },
          count: { $sum: 1 },
        },
      },
    ]),
    Task.find({
      ...baseMatch,
      status: { $ne: TASK_STATUSES.COMPLETED },
      dueDate: { $gte: startOfToday, $lte: nextSevenDays },
    })
      .sort({ dueDate: 1 })
      .limit(8)
      .populate('project', 'name key color')
      .populate('assignee', 'name email avatar')
      .lean(),
    Task.find({
      ...baseMatch,
      assignee: userId,
      status: { $ne: TASK_STATUSES.COMPLETED },
    })
      .sort({ dueDate: 1, createdAt: -1 })
      .limit(8)
      .populate('project', 'name key color')
      .lean(),
    Task.aggregate([
      { $match: { ...baseMatch, project: { $ne: null } } },
      {
        $group: {
          _id: '$project',
          total: { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ['$status', TASK_STATUSES.COMPLETED] }, 1, 0] },
          },
        },
      },
      {
        $lookup: {
          from: 'projects',
          localField: '_id',
          foreignField: '_id',
          as: 'projectDoc',
        },
      },
      { $unwind: '$projectDoc' },
      { $match: { 'projectDoc.isArchived': false } },
      { $sort: { total: -1 } },
      { $limit: 6 },
    ]),
  ]);

  const statusMap = Object.fromEntries(statusCounts.map((s) => [s._id, s.count]));
  const totalTasks = Object.values(statusMap).reduce((sum, n) => sum + n, 0);
  const completedTasks = statusMap[TASK_STATUSES.COMPLETED] || 0;
  const pendingTasks = totalTasks - completedTasks;

  const priorityMap = Object.fromEntries(priorityCounts.map((p) => [p._id, p.count]));
  const priorityDistribution = Object.values(TASK_PRIORITIES).map((priority) => ({
    priority,
    count: priorityMap[priority] || 0,
  }));

  const createdMap = new Map(weeklyCreated.map((d) => [d._id, d.count]));
  const completedMap = new Map(weeklyCompleted.map((d) => [d._id, d.count]));
  const weeklyProductivity = [];
  for (let i = 0; i < 7; i += 1) {
    const day = new Date(sevenDaysAgo);
    day.setUTCDate(sevenDaysAgo.getUTCDate() + i);
    const isoDay = day.toISOString().slice(0, 10);
    weeklyProductivity.push({
      date: isoDay,
      label: day.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
      created: createdMap.get(isoDay) || 0,
      completed: completedMap.get(isoDay) || 0,
    });
  }

  const projectCompletion = projectStatsRaw.map((item) => ({
    projectId: String(item._id),
    name: item.projectDoc.name,
    color: item.projectDoc.color || '#8B7CFF',
    total: item.total,
    completed: item.completed,
    completionRate: item.total > 0 ? Math.round((item.completed / item.total) * 100) : 0,
  }));

  return {
    totals: {
      totalTasks,
      completedTasks,
      pendingTasks,
      overdueTasks: overdueCount,
      todayTasks: todayCount,
      myPendingTasks: myPendingCount,
      activeProjects: activeProjectsCount,
      completionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
    },
    statusDistribution: Object.values(TASK_STATUSES).map((status) => ({
      status,
      count: statusMap[status] || 0,
    })),
    priorityDistribution,
    weeklyProductivity,
    projectCompletion,
    upcomingDeadlines,
    myTasks,
  };
}

export async function getDashboardActivity({ workspaceId, limit = 20 }) {
  return listWorkspaceActivities({ workspaceId, limit });
}
