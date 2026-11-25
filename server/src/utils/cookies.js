import env from '../config/env.js';
import { generateRandomToken } from './crypto.js';

export const REFRESH_COOKIE_NAME = 'taskflow_refresh_token';
export const CSRF_COOKIE_NAME = 'taskflow_csrf_token';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function baseCookieOptions() {
  const options = {
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAMESITE,
    path: '/',
  };
  if (env.COOKIE_DOMAIN) {
    options.domain = env.COOKIE_DOMAIN;
  }
  return options;
}

export function setAuthCookies(res, refreshToken) {
  const csrfToken = generateRandomToken(24);
  const base = baseCookieOptions();

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    ...base,
    httpOnly: true,
    maxAge: SEVEN_DAYS_MS,
  });

  // Readable by frontend JS for double-submit CSRF header on cookie-authenticated endpoints
  res.cookie(CSRF_COOKIE_NAME, csrfToken, {
    ...base,
    httpOnly: false,
    maxAge: SEVEN_DAYS_MS,
  });

  return csrfToken;
}

export function ensureCsrfCookie(req, res) {
  let token = req.cookies?.[CSRF_COOKIE_NAME];
  if (!token) {
    token = generateRandomToken(24);
    res.cookie(CSRF_COOKIE_NAME, token, {
      ...baseCookieOptions(),
      httpOnly: false,
      maxAge: SEVEN_DAYS_MS,
    });
  }
  return token;
}

export function clearAuthCookies(res) {
  const base = baseCookieOptions();
  res.clearCookie(REFRESH_COOKIE_NAME, { ...base, httpOnly: true });
  res.clearCookie(CSRF_COOKIE_NAME, { ...base, httpOnly: false });
}
