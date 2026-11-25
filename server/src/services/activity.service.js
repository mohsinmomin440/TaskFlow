import Activity from '../models/Activity.js';

export async function recordActivity(
  {
    workspaceId,
    actorId,
    action,
    entityType,
    entityId = null,
    projectId = null,
    taskId = null,
    summary,
    metadata = {},
  },
  session = null
) {
  const doc = {
    workspace: workspaceId,
    actor: actorId,
    action,
    entityType,
    entityId,
    project: projectId,
    task: taskId,
    summary,
    metadata,
  };

  if (session) {
    const [created] = await Activity.create([doc], { session });
    return created;
  }

  return Activity.create(doc);
}

export async function listWorkspaceActivities({
  workspaceId,
  taskId = null,
  projectId = null,
  limit = 30,
}) {
  const filter = { workspace: workspaceId };
  if (taskId) filter.task = taskId;
  if (projectId) filter.project = projectId;

  return Activity.find(filter)
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('actor', 'name email avatar jobTitle')
    .lean();
}
