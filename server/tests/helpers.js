import request from 'supertest';
import { createApp } from '../src/app.js';

export function buildTestApp() {
  return createApp();
}

export function extractCookieValue(setCookieHeaders, name) {
  const list = Array.isArray(setCookieHeaders) ? setCookieHeaders : [setCookieHeaders].filter(Boolean);
  for (const header of list) {
    if (header.startsWith(`${name}=`)) {
      return header.split(';')[0].slice(name.length + 1);
    }
  }
  return null;
}

export async function registerTestUser(app, overrides = {}) {
  const unique = `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
  const payload = {
    name: overrides.name || `User ${unique}`,
    email: overrides.email || `user.${unique}@taskflow.test`,
    password: overrides.password || 'StrongPass123',
    ...(overrides.workspaceName ? { workspaceName: overrides.workspaceName } : {}),
  };

  const res = await request(app).post('/api/v1/auth/register').send(payload);
  if (res.status !== 201) {
    throw new Error(`Failed to register test user: ${res.status} ${JSON.stringify(res.body)}`);
  }

  return {
    user: res.body.data.user,
    workspace: res.body.data.workspace,
    accessToken: res.body.data.accessToken,
    csrfToken: res.body.data.csrfToken,
    cookies: res.headers['set-cookie'],
    credentials: payload,
  };
}
