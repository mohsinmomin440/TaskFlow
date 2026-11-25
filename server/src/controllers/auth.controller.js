import * as authService from '../services/auth.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import {
  clearAuthCookies,
  ensureCsrfCookie,
  REFRESH_COOKIE_NAME,
  setAuthCookies,
} from '../utils/cookies.js';

export const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser({
    ...req.body,
    userAgent: req.get('user-agent') || '',
    ipAddress: req.ip || '',
  });

  const csrfToken = setAuthCookies(res, result.refreshToken);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Account registered successfully',
    data: {
      user: result.user,
      workspace: result.workspace,
      accessToken: result.accessToken,
      csrfToken,
    },
  });
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser({
    ...req.body,
    userAgent: req.get('user-agent') || '',
    ipAddress: req.ip || '',
  });

  const csrfToken = setAuthCookies(res, result.refreshToken);

  return sendSuccess(res, {
    message: 'Logged in successfully',
    data: {
      user: result.user,
      accessToken: result.accessToken,
      csrfToken,
    },
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
  const result = await authService.rotateRefreshToken({
    rawRefreshToken,
    userAgent: req.get('user-agent') || '',
    ipAddress: req.ip || '',
  });

  const csrfToken = setAuthCookies(res, result.refreshToken);

  return sendSuccess(res, {
    message: 'Session refreshed',
    data: {
      user: result.user,
      accessToken: result.accessToken,
      csrfToken,
    },
  });
});

export const logout = asyncHandler(async (req, res) => {
  const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
  await authService.logoutSession({ rawRefreshToken });
  clearAuthCookies(res);

  return sendSuccess(res, {
    message: 'Logged out successfully',
  });
});

export const me = asyncHandler(async (req, res) => {
  const csrfToken = ensureCsrfCookie(req, res);
  return sendSuccess(res, {
    message: 'Authenticated user retrieved',
    data: {
      user: req.user.toJSON(),
      csrfToken,
    },
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  await authService.requestPasswordReset({ email: req.body.email });
  return sendSuccess(res, {
    message: 'If an account matches that email, a password reset link has been sent.',
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPasswordWithToken(req.body);
  clearAuthCookies(res);
  return sendSuccess(res, {
    message: 'Password has been reset successfully. Please log in.',
  });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const user = await authService.verifyEmailWithToken(req.body);
  return sendSuccess(res, {
    message: 'Email verified successfully',
    data: { user },
  });
});

export const resendVerification = asyncHandler(async (req, res) => {
  await authService.resendVerificationEmail({ user: req.user });
  return sendSuccess(res, {
    message: 'Verification email sent',
  });
});

export const listSessions = asyncHandler(async (req, res) => {
  const sessions = await authService.listUserSessions({
    userId: req.user._id,
    currentRawRefreshToken: req.cookies?.[REFRESH_COOKIE_NAME],
  });
  return sendSuccess(res, {
    message: 'Active sessions retrieved',
    data: sessions,
  });
});

export const revokeSession = asyncHandler(async (req, res) => {
  await authService.revokeUserSession({
    userId: req.user._id,
    sessionId: req.params.sessionId,
  });
  return sendSuccess(res, {
    message: 'Session revoked',
  });
});

export const revokeAllSessions = asyncHandler(async (req, res) => {
  const result = await authService.revokeAllUserSessions({ userId: req.user._id });
  clearAuthCookies(res);
  return sendSuccess(res, {
    message: 'All active sessions revoked',
    data: result,
  });
});
