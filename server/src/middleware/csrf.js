import ApiError from '../utils/ApiError.js';
import { CSRF_COOKIE_NAME, REFRESH_COOKIE_NAME } from '../utils/cookies.js';
import { timingSafeEqualStrings } from '../utils/crypto.js';

/**
 * Enforces double-submit CSRF token validation whenever a request carries
 * the HttpOnly refresh cookie to prevent cross-site state-changing requests.
 */
export function verifyCsrf(req, _res, next) {
  const hasRefreshCookie = Boolean(req.cookies?.[REFRESH_COOKIE_NAME]);
  if (!hasRefreshCookie) {
    return next();
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.get('X-CSRF-Token');

  if (!cookieToken || !headerToken || !timingSafeEqualStrings(cookieToken, headerToken)) {
    return next(new ApiError(403, 'Invalid or missing CSRF token', 'CSRF_INVALID'));
  }

  return next();
}
