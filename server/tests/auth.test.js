import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { getRecordedEmails } from '../src/utils/email.js';
import { buildTestApp, registerTestUser } from './helpers.js';

describe('Authentication, Sessions & Security', () => {
  it('registers a user, creates an initial workspace, and strips sensitive fields', async () => {
    const app = buildTestApp();
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Alice Vance',
      email: 'alice@example.com',
      password: 'Password123',
      workspaceName: 'Alice Studio',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeTypeOf('string');
    expect(res.body.data.csrfToken).toBeTypeOf('string');
    expect(res.body.data.user.email).toBe('alice@example.com');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.workspace.name).toBe('Alice Studio');

    // Duplicate email returns 409
    const dup = await request(app).post('/api/v1/auth/register').send({
      name: 'Alice Clone',
      email: 'alice@example.com',
      password: 'Password123',
    });
    expect(dup.status).toBe(409);
    expect(dup.body.code).toBe('EMAIL_TAKEN');
  });

  it('rejects invalid login credentials and enforces rate limiting when enabled', async () => {
    const app = buildTestApp();
    await registerTestUser(app, { email: 'login@example.com', password: 'Password123' });

    const bad = await request(app).post('/api/v1/auth/login').send({
      email: 'login@example.com',
      password: 'WrongPassword123',
    });
    expect(bad.status).toBe(401);
    expect(bad.body.code).toBe('INVALID_CREDENTIALS');

    const good = await request(app).post('/api/v1/auth/login').send({
      email: 'login@example.com',
      password: 'Password123',
    });
    expect(good.status).toBe(200);
    expect(good.body.data.accessToken).toBeTypeOf('string');

    // Trigger rate limit (max 25 attempts per window)
    let hit429 = false;
    for (let i = 0; i < 27; i += 1) {
      const attempt = await request(app)
        .post('/api/v1/auth/login')
        .set('x-enforce-rate-limit', 'true')
        .send({ email: 'login@example.com', password: 'WrongPassword123' });
      if (attempt.status === 429) {
        hit429 = true;
        break;
      }
    }
    expect(hit429).toBe(true);
  });

  it('rotates refresh tokens, enforces CSRF, detects token reuse, and revokes on logout', async () => {
    const app = buildTestApp();
    const { cookies, csrfToken } = await registerTestUser(app);

    // Missing CSRF header when cookie is present must fail
    const noCsrf = await request(app).post('/api/v1/auth/refresh').set('Cookie', cookies);
    expect(noCsrf.status).toBe(403);
    expect(noCsrf.body.code).toBe('CSRF_INVALID');

    // Valid refresh rotates token
    const refreshed = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookies)
      .set('X-CSRF-Token', csrfToken);
    expect(refreshed.status).toBe(200);
    const nextCookies = refreshed.headers['set-cookie'];
    const nextCsrf = refreshed.body.data.csrfToken;
    expect(nextCookies).toBeDefined();

    // Reuse of old refresh token must fail AND revoke the whole family
    const reuseAttempt = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookies)
      .set('X-CSRF-Token', csrfToken);
    expect(reuseAttempt.status).toBe(401);
    expect(reuseAttempt.body.code).toBe('TOKEN_REUSE_DETECTED');

    // Even the newly rotated token from that compromised family is now revoked
    const afterCompromise = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', nextCookies)
      .set('X-CSRF-Token', nextCsrf);
    expect(afterCompromise.status).toBe(401);

    // Fresh login + logout invalidates session
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: refreshed.body.data.user.email,
      password: 'StrongPass123',
    });
    const loginCookies = loginRes.headers['set-cookie'];
    const loginCsrf = loginRes.body.data.csrfToken;

    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Cookie', loginCookies)
      .set('X-CSRF-Token', loginCsrf);
    expect(logoutRes.status).toBe(200);

    const postLogoutRefresh = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', loginCookies)
      .set('X-CSRF-Token', loginCsrf);
    expect(postLogoutRefresh.status).toBe(401);
  });

  it('verifies email, resets password, updates profile, and manages active sessions', async () => {
    const app = buildTestApp();
    const { accessToken, cookies, credentials } = await registerTestUser(app, {
      email: 'verify@example.com',
    });

    const emailsAfterReg = getRecordedEmails();
    const verifyEmailMsg = emailsAfterReg.find((m) => m.to === 'verify@example.com');
    const verifyToken = verifyEmailMsg.text.match(/token=([a-f0-9]+)/i)?.[1];
    expect(verifyToken).toBeTruthy();

    const verifyRes = await request(app)
      .post('/api/v1/auth/verify-email')
      .send({ token: verifyToken });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.user.isEmailVerified).toBe(true);

    // Profile update
    const profileRes = await request(app)
      .patch('/api/v1/users/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ jobTitle: 'Lead Architect', bio: 'Building TaskFlow' });
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.data.jobTitle).toBe('Lead Architect');

    // Active sessions list
    const sessionsRes = await request(app)
      .get('/api/v1/auth/sessions')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('Cookie', cookies);
    expect(sessionsRes.status).toBe(200);
    expect(sessionsRes.body.data.length).toBeGreaterThanOrEqual(1);

    // Forgot & reset password
    const forgotRes = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: credentials.email });
    expect(forgotRes.status).toBe(200);

    const resetEmailMsg = getRecordedEmails()
      .reverse()
      .find((m) => m.subject.includes('Reset your TaskFlow password'));
    const resetToken = resetEmailMsg.text.match(/token=([a-f0-9]+)/i)?.[1];
    expect(resetToken).toBeTruthy();

    const resetRes = await request(app).post('/api/v1/auth/reset-password').send({
      token: resetToken,
      password: 'NewStrongPassword123',
    });
    expect(resetRes.status).toBe(200);

    // Old password fails, new password succeeds
    const oldLogin = await request(app).post('/api/v1/auth/login').send({
      email: credentials.email,
      password: credentials.password,
    });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app).post('/api/v1/auth/login').send({
      email: credentials.email,
      password: 'NewStrongPassword123',
    });
    expect(newLogin.status).toBe(200);
  });
});
