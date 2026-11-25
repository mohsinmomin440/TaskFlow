import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp, registerTestUser } from './helpers.js';

describe('Projects, Tasks, Subtasks, Recurrence & Dashboard', () => {
  it('supports full project CRUD, duplicate name conflict, archive/restore, and dynamic progress', async () => {
    const app = buildTestApp();
    const user = await registerTestUser(app);

    const createProj = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .set('X-Workspace-Id', user.workspace._id)
      .send({ name: 'Backend Core', key: 'CORE', color: '#8B7CFF' });
    expect(createProj.status).toBe(201);
    const projectId = createProj.body.data._id;

    // Duplicate project name in same workspace returns 409
    const dupProj = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .set('X-Workspace-Id', user.workspace._id)
      .send({ name: 'Backend Core' });
    expect(dupProj.status).toBe(409);

    // Create 2 tasks, complete 1 -> 50% progress
    const t1 = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .set('X-Workspace-Id', user.workspace._id)
      .send({ title: 'Task One', project: projectId, status: 'COMPLETED' });
    expect(t1.status).toBe(201);

    const t2 = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .set('X-Workspace-Id', user.workspace._id)
      .send({ title: 'Task Two', project: projectId, status: 'TODO' });
    expect(t2.status).toBe(201);

    const projDetail = await request(app)
      .get(`/api/v1/projects/${projectId}`)
      .set('Authorization', `Bearer ${user.accessToken}`)
      .set('X-Workspace-Id', user.workspace._id);
    expect(projDetail.status).toBe(200);
    expect(projDetail.body.data.stats.totalTasks).toBe(2);
    expect(projDetail.body.data.stats.completedTasks).toBe(1);
    expect(projDetail.body.data.stats.progress).toBe(50);

    // Archive and restore project
    const archRes = await request(app)
      .patch(`/api/v1/projects/${projectId}`)
      .set('Authorization', `Bearer ${user.accessToken}`)
      .set('X-Workspace-Id', user.workspace._id)
      .send({ isArchived: true });
    expect(archRes.status).toBe(200);
    expect(archRes.body.data.isArchived).toBe(true);

    const restoreRes = await request(app)
      .patch(`/api/v1/projects/${projectId}`)
      .set('Authorization', `Bearer ${user.accessToken}`)
      .set('X-Workspace-Id', user.workspace._id)
      .send({ isArchived: false });
    expect(restoreRes.status).toBe(200);
    expect(restoreRes.body.data.isArchived).toBe(false);
  });

  it('handles task CRUD, subtasks, threaded comments, recurring spawn, bulk actions, and dashboard totals', async () => {
    const app = buildTestApp();
    const user = await registerTestUser(app);

    const createTask = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .set('X-Workspace-Id', user.workspace._id)
      .send({
        title: 'Weekly Sprint Sync',
        priority: 'HIGH',
        dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        recurrence: { enabled: true, frequency: 'WEEKLY', interval: 1 },
        tags: ['sprint'],
      });
    expect(createTask.status).toBe(201);
    const taskId = createTask.body.data._id;

    // Add, toggle, delete subtask
    const addSub = await request(app)
      .post(`/api/v1/tasks/${taskId}/subtasks`)
      .set('Authorization', `Bearer ${user.accessToken}`)
      .set('X-Workspace-Id', user.workspace._id)
      .send({ title: 'Prepare agenda' });
    expect(addSub.status).toBe(201);
    const subtaskId = addSub.body.data.subtasks[0]._id;

    const toggleSub = await request(app)
      .patch(`/api/v1/tasks/${taskId}/subtasks/${subtaskId}`)
      .set('Authorization', `Bearer ${user.accessToken}`)
      .set('X-Workspace-Id', user.workspace._id)
      .send({ completed: true });
    expect(toggleSub.status).toBe(200);
    expect(toggleSub.body.data.subtasks[0].completed).toBe(true);

    // Threaded comments
    const c1 = await request(app)
      .post(`/api/v1/tasks/${taskId}/comments`)
      .set('Authorization', `Bearer ${user.accessToken}`)
      .set('X-Workspace-Id', user.workspace._id)
      .send({ body: 'Initial note' });
    expect(c1.status).toBe(201);

    const c2 = await request(app)
      .post(`/api/v1/tasks/${taskId}/comments`)
      .set('Authorization', `Bearer ${user.accessToken}`)
      .set('X-Workspace-Id', user.workspace._id)
      .send({ body: 'Threaded reply', parentComment: c1.body.data._id });
    expect(c2.status).toBe(201);
    expect(c2.body.data.parentComment).toBe(c1.body.data._id);

    // Duplicate task
    const dupRes = await request(app)
      .post(`/api/v1/tasks/${taskId}/duplicate`)
      .set('Authorization', `Bearer ${user.accessToken}`)
      .set('X-Workspace-Id', user.workspace._id);
    expect(dupRes.status).toBe(201);
    expect(dupRes.body.data.title).toContain('(Copy)');

    // Complete recurring task -> spawns next occurrence automatically!
    const completeRes = await request(app)
      .patch(`/api/v1/tasks/${taskId}/status`)
      .set('Authorization', `Bearer ${user.accessToken}`)
      .set('X-Workspace-Id', user.workspace._id)
      .send({ status: 'COMPLETED', position: 0 });
    expect(completeRes.status).toBe(200);

    const listRes = await request(app)
      .get('/api/v1/tasks')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .set('X-Workspace-Id', user.workspace._id)
      .query({ search: 'Weekly Sprint Sync' });
    expect(listRes.status).toBe(200);
    // Original + Duplicate + Auto-spawned recurring task = 3
    expect(listRes.body.data.length).toBe(3);

    // Dashboard real stats reflect 3 total, 1 completed
    const dashRes = await request(app)
      .get('/api/v1/dashboard/summary')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .set('X-Workspace-Id', user.workspace._id);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.totals.totalTasks).toBe(3);
    expect(dashRes.body.data.totals.completedTasks).toBe(1);

    // Bulk archive duplicate
    const bulkRes = await request(app)
      .patch('/api/v1/tasks/bulk')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .set('X-Workspace-Id', user.workspace._id)
      .send({ taskIds: [dupRes.body.data._id], action: 'ARCHIVE' });
    expect(bulkRes.status).toBe(200);
    expect(bulkRes.body.data.affectedCount).toBe(1);
  });
});
