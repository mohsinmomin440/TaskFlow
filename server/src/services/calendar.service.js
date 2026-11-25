import Task from '../models/Task.js';

export async function getCalendarEvents({ workspaceId, startDate, endDate, projectId, priority }) {
  const filter = {
    workspace: workspaceId,
    isArchived: false,
  };

  if (projectId) filter.project = projectId;
  if (priority) filter.priority = priority;

  if (startDate && endDate) {
    filter.$or = [
      { dueDate: { $gte: startDate, $lte: endDate } },
      { startDate: { $gte: startDate, $lte: endDate } },
      {
        $and: [{ startDate: { $lte: startDate } }, { dueDate: { $gte: endDate } }],
      },
    ];
  } else {
    filter.$or = [{ dueDate: { $ne: null } }, { startDate: { $ne: null } }];
  }

  return Task.find(filter)
    .sort({ dueDate: 1, startDate: 1 })
    .populate('project', 'name key color')
    .populate('assignee', 'name email avatar')
    .lean();
}
