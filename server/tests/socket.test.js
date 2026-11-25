import http from 'node:http';
import request from 'supertest';
import { io as createSocketClient } from 'socket.io-client';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { initSocketServer, resetSocketServer } from '../src/sockets/index.js';
import { registerTestUser } from './helpers.js';

describe('Socket.IO Authentication & Room Authorization', () => {
  let httpServer = null;
  const activeSockets = [];

  afterEach(async () => {
    activeSockets.forEach((s) => s.disconnect());
    activeSockets.length = 0;
    resetSocketServer();
    if (httpServer) {
      httpServer.closeAllConnections?.();
      await new Promise((resolve) => httpServer.close(resolve));
      httpServer = null;
    }
  });

  async function startServer() {
    const app = createApp();
    httpServer = http.createServer(app);
    initSocketServer(httpServer);
    await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
    const port = httpServer.address().port;
    return { app, url: `http://127.0.0.1:${port}` };
  }

  it('rejects unauthenticated sockets, blocks unauthorized workspace joins, and emits task:created to authorized members', async () => {
    const { app, url } = await startServer();
    const userA = await registerTestUser(app, { workspaceName: 'Socket Alpha' });
    const userB = await registerTestUser(app, { workspaceName: 'Socket Beta' });

    // Unauthenticated client rejected
    await expect(
      new Promise((resolve, reject) => {
        const client = createSocketClient(url, { transports: ['websocket'] });
        activeSockets.push(client);
        client.on('connect', () => reject(new Error('Should not have connected')));
        client.on('connect_error', (err) => resolve(err.message));
      })
    ).resolves.toContain('UNAUTHORIZED');

    // Authenticated userB cannot join userA's workspace room
    const socketB = createSocketClient(url, {
      auth: { token: userB.accessToken },
      transports: ['websocket'],
    });
    activeSockets.push(socketB);
    await new Promise((resolve) => socketB.on('connect', resolve));

    const forbiddenAck = await new Promise((resolve) => {
      socketB.emit('workspace:join', { workspaceId: userA.workspace._id }, resolve);
    });
    expect(forbiddenAck.ok).toBe(false);
    expect(forbiddenAck.code).toBe('WORKSPACE_FORBIDDEN');

    // Authorized userA joins and receives task:created after REST DB write
    const socketA = createSocketClient(url, {
      auth: { token: userA.accessToken },
      transports: ['websocket'],
    });
    activeSockets.push(socketA);
    await new Promise((resolve) => socketA.on('connect', resolve));

    const joinAck = await new Promise((resolve) => {
      socketA.emit('workspace:join', { workspaceId: userA.workspace._id }, resolve);
    });
    expect(joinAck.ok).toBe(true);

    const receivedEventPromise = new Promise((resolve) => {
      socketA.once('task:created', resolve);
    });

    await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .set('X-Workspace-Id', userA.workspace._id)
      .send({ title: 'Realtime Socket Task' });

    const createdPayload = await receivedEventPromise;
    expect(createdPayload.title).toBe('Realtime Socket Task');
  });
});
