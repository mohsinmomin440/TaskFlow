import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { runReminderSweep } from '../src/jobs/reminder.job.js';
import { buildTestApp, registerTestUser } from './helpers.js';

describe('Attachments, Notifications, Reminder Jobs & Analytics', () => {
  it('uploads, downloads, validates types, enforces isolation, and deletes attachments', async () => {
    const app = buildTestApp();
    const owner = await registerTestUser(app);
    const outsider = await registerTestUser(app);

    const taskRes = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .set('X-Workspace-Id', owner.workspace._id)
      .send({ title: 'Design Spec Attachment Task' });
    const taskId = taskRes.body.data._id;

    // Reject dangerous executable/script extension
    const rejectedUpload = await request(app)
      .post('/api/v1/attachments')
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .set('X-Workspace-Id', owner.workspace._id)
      .field('taskId', taskId)
      .attach('file', Buffer.from('console.log(1)'), {
        filename: 'evil.js',
        contentType: 'application/javascript',
      });
    expect(rejectedUpload.status).toBe(400);
    expect(rejectedUpload.body.code).toBe('UNSUPPORTED_FILE_TYPE');

    // Upload valid text/plain specification file
    const filePayload = Buffer.from('TaskFlow architecture specification v1');
    const uploadRes = await request(app)
      .post('/api/v1/attachments')
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .set('X-Workspace-Id', owner.workspace._id)
      .field('taskId', taskId)
      .attach('file', filePayload, {
        filename: 'spec.txt',
        contentType: 'text/plain',
      });
    expect(uploadRes.status).toBe(201);
    const attachmentId = uploadRes.body.data._id;
    expect(uploadRes.body.data.storedName).toBeUndefined();

    // Cross-workspace download blocked
    const crossDownload = await request(app)
      .get(`/api/v1/attachments/${attachmentId}`)
      .set('Authorization', `Bearer ${outsider.accessToken}`)
      .set('X-Workspace-Id', outsider.workspace._id);
    expect(crossDownload.status).toBe(404);

    // Authorized download returns exact bytes + security headers
    const downloadRes = await request(app)
      .get(`/api/v1/attachments/${attachmentId}`)
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .set('X-Workspace-Id', owner.workspace._id);
    expect(downloadRes.status).toBe(200);
    expect(downloadRes.headers['x-content-type-options']).toBe('nosniff');
    expect(downloadRes.text).toBe('TaskFlow architecture specification v1');

    // Delete attachment
    const delRes = await request(app)
      .delete(`/api/v1/attachments/${attachmentId}`)
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .set('X-Workspace-Id', owner.workspace._id);
    expect(delRes.status).toBe(200);
  });

  it('generates reminder notifications, supports mark-read, computes analytics, and exports safe CSV', async () => {
    const app = buildTestApp();
    const user = await registerTestUser(app);

    // Create an overdue task and a formula-injection title task to verify CSV escaping
    const overdueDate = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .set('X-Workspace-Id', user.workspace._id)
      .send({
        title: '=HYPERLINK("http://evil.local")',
        priority: 'URGENT',
        dueDate: overdueDate,
        assignee: user.user._id,
      });

    await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .set('X-Workspace-Id', user.workspace._id)
      .send({
        title: 'Completed Task',
        status: 'COMPLETED',
        assignee: user.user._id,
      });

    // Run reminder sweep job
    const sweep = await runReminderSweep();
    expect(sweep.overdueAlertsSent).toBe(1);

    // Verify notification exists and mark all as read
    const notifList = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .set('X-Workspace-Id', user.workspace._id);
    expect(notifList.status).toBe(200);
    expect(notifList.body.data.length).toBe(1);
    expect(notifList.body.meta.unreadCount).toBe(1);

    const markAll = await request(app)
      .patch('/api/v1/notifications/read-all')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .set('X-Workspace-Id', user.workspace._id);
    expect(markAll.status).toBe(200);
    expect(markAll.body.data.updatedCount).toBe(1);

    // Analytics overview & workload
    const overview = await request(app)
      .get('/api/v1/analytics/overview')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .set('X-Workspace-Id', user.workspace._id);
    expect(overview.status).toBe(200);
    expect(overview.body.data.totalTasks).toBe(2);
    expect(overview.body.data.completedTasks).toBe(1);
    expect(overview.body.data.overdueTasks).toBe(1);
    expect(overview.body.data.completionPercentage).toBe(50);

    const workload = await request(app)
      .get('/api/v1/analytics/workload')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .set('X-Workspace-Id', user.workspace._id);
    expect(workload.status).toBe(200);
    expect(workload.body.data[0].assignedTasks).toBe(2);

    // CSV export neutralizes leading '=' formula injection
    const csvRes = await request(app)
      .get('/api/v1/analytics/export')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .set('X-Workspace-Id', user.workspace._id);
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers['content-type']).toContain('text/csv');
    expect(csvRes.text).toContain("'=HYPERLINK");
  });
});
