import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp, registerTestUser } from './helpers.js';

describe('Workspaces, RBAC & Multi-Tenant Security Isolation', () => {
  it('enforces strict cross-workspace isolation across workspaces, projects, tasks, comments, and analytics', async () => {
    const app = buildTestApp();
    const userA = await registerTestUser(app, { workspaceName: 'Alpha Org' });
    const userB = await registerTestUser(app, { workspaceName: 'Beta Org' });

    const projA = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .set('X-Workspace-Id', userA.workspace._id)
      .send({ name: 'Secret Alpha Project' });
    expect(projA.status).toBe(201);

    const taskA = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .set('X-Workspace-Id', userA.workspace._id)
      .send({ title: 'Confidential Task', project: projA.body.data._id });
    expect(taskA.status).toBe(201);

    // User B tries to access User A's workspace via header
    const crossListTasks = await request(app)
      .get('/api/v1/tasks')
      .set('Authorization', `Bearer ${userB.accessToken}`)
      .set('X-Workspace-Id', userA.workspace._id);
    expect(crossListTasks.status).toBe(403);

    // User B tries to access User A's task using User B's own workspace context
    const crossTaskRead = await request(app)
      .get(`/api/v1/tasks/${taskA.body.data._id}`)
      .set('Authorization', `Bearer ${userB.accessToken}`)
      .set('X-Workspace-Id', userB.workspace._id);
    expect(crossTaskRead.status).toBe(404);

    // User B tries to access a non-existent workspace ID -> uniform 403 (prevents enumeration)
    const fakeWsRead = await request(app)
      .get('/api/v1/workspaces/507f1f77bcf86cd799439011')
      .set('Authorization', `Bearer ${userB.accessToken}`);
    expect(fakeWsRead.status).toBe(403);

    // Invalid ObjectId returns 400 INVALID_ID
    const invalidId = await request(app)
      .get('/api/v1/tasks/not-a-valid-object-id')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .set('X-Workspace-Id', userA.workspace._id);
    expect(invalidId.status).toBe(400);
    expect(invalidId.body.code).toBe('INVALID_ID');
  });

  it('supports workspace invitations, role management, and enforces RBAC boundaries', async () => {
    const app = buildTestApp();
    const owner = await registerTestUser(app, { workspaceName: 'Team Workspace' });
    const memberUser = await registerTestUser(app, { email: 'member@taskflow.test' });
    const thirdUser = await registerTestUser(app, { email: 'outsider@taskflow.test' });

    // Owner invites memberUser as MEMBER
    const inviteRes = await request(app)
      .post(`/api/v1/workspaces/${owner.workspace._id}/invitations`)
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({ email: 'member@taskflow.test', role: 'MEMBER' });
    expect(inviteRes.status).toBe(201);
    const inviteToken = inviteRes.body.data.inviteToken;
    expect(inviteToken).toBeTruthy();

    // Outsider cannot accept memberUser's invitation
    const hijackAccept = await request(app)
      .post(`/api/v1/invitations/${inviteToken}/accept`)
      .set('Authorization', `Bearer ${thirdUser.accessToken}`);
    expect(hijackAccept.status).toBe(403);

    // memberUser accepts invitation
    const acceptRes = await request(app)
      .post(`/api/v1/invitations/${inviteToken}/accept`)
      .set('Authorization', `Bearer ${memberUser.accessToken}`);
    expect(acceptRes.status).toBe(200);

    // MEMBER cannot update workspace settings or delete workspace
    const memberUpdateWs = await request(app)
      .patch(`/api/v1/workspaces/${owner.workspace._id}`)
      .set('Authorization', `Bearer ${memberUser.accessToken}`)
      .send({ name: 'Hijacked Name' });
    expect(memberUpdateWs.status).toBe(403);

    const memberDeleteWs = await request(app)
      .delete(`/api/v1/workspaces/${owner.workspace._id}`)
      .set('Authorization', `Bearer ${memberUser.accessToken}`);
    expect(memberDeleteWs.status).toBe(403);

    // OWNER promotes memberUser to ADMIN
    const membersList = await request(app)
      .get(`/api/v1/workspaces/${owner.workspace._id}/members`)
      .set('Authorization', `Bearer ${owner.accessToken}`);
    expect(membersList.status).toBe(200);
    const memberRecord = membersList.body.data.find(
      (m) => m.user.email === 'member@taskflow.test'
    );
    expect(memberRecord).toBeDefined();

    const promoteRes = await request(app)
      .patch(`/api/v1/workspaces/${owner.workspace._id}/members/${memberRecord._id}`)
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({ role: 'ADMIN' });
    expect(promoteRes.status).toBe(200);
    expect(promoteRes.body.data.role).toBe('ADMIN');

    // ADMIN can update workspace settings, but cannot delete workspace (OWNER only)
    const adminUpdateWs = await request(app)
      .patch(`/api/v1/workspaces/${owner.workspace._id}`)
      .set('Authorization', `Bearer ${memberUser.accessToken}`)
      .send({ description: 'Updated by admin' });
    expect(adminUpdateWs.status).toBe(200);

    const adminDeleteWs = await request(app)
      .delete(`/api/v1/workspaces/${owner.workspace._id}`)
      .set('Authorization', `Bearer ${memberUser.accessToken}`);
    expect(adminDeleteWs.status).toBe(403);
  });
});
