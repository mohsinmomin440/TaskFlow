import bcrypt from 'bcryptjs';
import { runInTransaction } from '../config/db.js';
import env from '../config/env.js';
import { WORKSPACE_ROLES } from '../constants/enums.js';
import RefreshToken from '../models/RefreshToken.js';
import User from '../models/User.js';
import Workspace from '../models/Workspace.js';
import WorkspaceMember from '../models/WorkspaceMember.js';
import { buildPasswordResetEmail, buildVerificationEmail } from '../templates/email.templates.js';
import ApiError from '../utils/ApiError.js';
import { generateRandomToken, hashToken } from '../utils/crypto.js';
import { sendEmail } from '../utils/email.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt.js';
import { slugify } from '../utils/strings.js';

const DUMMY_PASSWORD_HASH = '$2a$12$C6UzMDM.H6dfI/f/IKcEeO6xH7r9Y6F0w8I5s1Q9t2M3N4O5P6Q7u';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const ONE_HOUR_MS = 60 * 60 * 1000;

async function generateUniqueWorkspaceSlug(baseName, session = null) {
  const base = slugify(baseName) || 'workspace';
  let candidate = base;
  let exists = await Workspace.exists({ slug: candidate }).session(session);
  while (exists) {
    candidate = `${base}-${generateRandomToken(3)}`;
    exists = await Workspace.exists({ slug: candidate }).session(session);
  }
  return candidate;
}

async function issueSessionTokens(
  { user, familyId = null, userAgent = '', ipAddress = '' },
  session = null
) {
  const resolvedFamilyId = familyId || generateRandomToken(16);
  const tokenId = generateRandomToken(16);
  const refreshToken = signRefreshToken({
    userId: user._id,
    familyId: resolvedFamilyId,
    tokenId,
  });
  const tokenHash = hashToken(refreshToken);

  const doc = {
    user: user._id,
    tokenHash,
    familyId: resolvedFamilyId,
    expiresAt: new Date(Date.now() + SEVEN_DAYS_MS),
    userAgent: String(userAgent || '').slice(0, 300),
    ipAddress: String(ipAddress || '').slice(0, 64),
    lastUsedAt: new Date(),
  };

  if (session) {
    await RefreshToken.create([doc], { session });
  } else {
    await RefreshToken.create(doc);
  }

  const accessToken = signAccessToken(user);
  return { accessToken, refreshToken, tokenHash };
}

export async function registerUser({ name, email, password, workspaceName, userAgent, ipAddress }) {
  const existing = await User.exists({ email });
  if (existing) {
    throw ApiError.conflict('An account with this email already exists', 'EMAIL_TAKEN');
  }

  const passwordHash = await bcrypt.hash(password, env.BCRYPT_SALT_ROUNDS);
  const rawVerificationToken = generateRandomToken(32);
  const emailVerificationTokenHash = hashToken(rawVerificationToken);

  const result = await runInTransaction(async (session) => {
    const [user] = await User.create(
      [
        {
          name,
          email,
          passwordHash,
          emailVerificationTokenHash,
          emailVerificationExpiresAt: new Date(Date.now() + ONE_DAY_MS),
          lastLoginAt: new Date(),
        },
      ],
      session ? { session } : {}
    );

    const resolvedWorkspaceName = workspaceName || `${name.split(' ')[0]}'s Workspace`;
    const slug = await generateUniqueWorkspaceSlug(resolvedWorkspaceName, session);

    const [workspace] = await Workspace.create(
      [
        {
          name: resolvedWorkspaceName,
          slug,
          description: 'Default workspace',
          owner: user._id,
        },
      ],
      session ? { session } : {}
    );

    await WorkspaceMember.create(
      [
        {
          workspace: workspace._id,
          user: user._id,
          role: WORKSPACE_ROLES.OWNER,
        },
      ],
      session ? { session } : {}
    );

    user.activeWorkspace = workspace._id;
    await user.save(session ? { session } : {});

    const tokens = await issueSessionTokens({ user, userAgent, ipAddress }, session);

    return {
      user: user.toJSON(),
      workspace: workspace.toJSON(),
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  });

  const verifyUrl = `${env.CLIENT_URL}/verify-email?token=${rawVerificationToken}`;
  const mail = buildVerificationEmail({ name: result.user.name, verifyUrl });
  await sendEmail({ to: result.user.email, ...mail });

  return result;
}

export async function loginUser({ email, password, userAgent, ipAddress }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const hashToCheck = user?.passwordHash || DUMMY_PASSWORD_HASH;
  const passwordValid = await bcrypt.compare(password, hashToCheck);

  if (!user || !passwordValid) {
    throw ApiError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const tokens = await issueSessionTokens({ user, userAgent, ipAddress });

  return {
    user: user.toJSON(),
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };
}

export async function rotateRefreshToken({ rawRefreshToken, userAgent, ipAddress }) {
  if (!rawRefreshToken) {
    throw ApiError.unauthorized('Refresh token cookie is missing', 'MISSING_REFRESH_TOKEN');
  }

  const decoded = verifyRefreshToken(rawRefreshToken);
  const incomingHash = hashToken(rawRefreshToken);

  const tokenRecord = await RefreshToken.findOne({ tokenHash: incomingHash });

  // Reuse detection: if token was already rotated/revoked or does not exist, revoke entire family
  if (!tokenRecord) {
    await RefreshToken.updateMany(
      { familyId: decoded.familyId, revokedAt: null },
      { $set: { revokedAt: new Date(), revokedReason: 'UNKNOWN_TOKEN_IN_FAMILY' } }
    );
    throw ApiError.unauthorized('Refresh session is invalid', 'INVALID_REFRESH_TOKEN');
  }

  if (tokenRecord.revokedAt) {
    await RefreshToken.updateMany(
      { familyId: tokenRecord.familyId, revokedAt: null },
      { $set: { revokedAt: new Date(), revokedReason: 'TOKEN_REUSE_DETECTED' } }
    );
    throw ApiError.unauthorized(
      'Refresh token reuse detected. Session revoked.',
      'TOKEN_REUSE_DETECTED'
    );
  }

  if (tokenRecord.expiresAt.getTime() <= Date.now()) {
    tokenRecord.revokedAt = new Date();
    tokenRecord.revokedReason = 'EXPIRED';
    await tokenRecord.save();
    throw ApiError.unauthorized('Refresh token expired', 'REFRESH_TOKEN_EXPIRED');
  }

  const user = await User.findById(tokenRecord.user);
  if (!user) {
    tokenRecord.revokedAt = new Date();
    tokenRecord.revokedReason = 'USER_NOT_FOUND';
    await tokenRecord.save();
    throw ApiError.unauthorized('Account not found', 'USER_NOT_FOUND');
  }

  const nextTokens = await runInTransaction(async (session) => {
    const issued = await issueSessionTokens(
      {
        user,
        familyId: tokenRecord.familyId,
        userAgent,
        ipAddress,
      },
      session
    );

    tokenRecord.revokedAt = new Date();
    tokenRecord.revokedReason = 'ROTATED';
    tokenRecord.replacedByTokenHash = issued.tokenHash;
    tokenRecord.lastUsedAt = new Date();
    await tokenRecord.save(session ? { session } : {});

    return issued;
  });

  return {
    user: user.toJSON(),
    accessToken: nextTokens.accessToken,
    refreshToken: nextTokens.refreshToken,
  };
}

export async function logoutSession({ rawRefreshToken }) {
  if (!rawRefreshToken) return;
  const tokenHash = hashToken(rawRefreshToken);
  const record = await RefreshToken.findOne({ tokenHash });
  if (!record) return;

  await RefreshToken.updateMany(
    { familyId: record.familyId, revokedAt: null },
    { $set: { revokedAt: new Date(), revokedReason: 'USER_LOGOUT' } }
  );
}

export async function listUserSessions({ userId, currentRawRefreshToken }) {
  const currentHash = currentRawRefreshToken ? hashToken(currentRawRefreshToken) : null;
  const sessions = await RefreshToken.find({
    user: userId,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  })
    .sort({ lastUsedAt: -1 })
    .lean();

  return sessions.map((s) => ({
    _id: s._id,
    familyId: s.familyId,
    userAgent: s.userAgent,
    ipAddress: s.ipAddress,
    lastUsedAt: s.lastUsedAt,
    createdAt: s.createdAt,
    expiresAt: s.expiresAt,
    isCurrent: Boolean(currentHash && s.tokenHash === currentHash),
  }));
}

export async function revokeUserSession({ userId, sessionId }) {
  const sessionDoc = await RefreshToken.findOne({ _id: sessionId, user: userId });
  if (!sessionDoc) {
    throw ApiError.notFound('Session not found', 'SESSION_NOT_FOUND');
  }

  await RefreshToken.updateMany(
    { familyId: sessionDoc.familyId, user: userId, revokedAt: null },
    { $set: { revokedAt: new Date(), revokedReason: 'REVOKED_BY_USER' } }
  );
}

export async function revokeAllUserSessions({ userId }) {
  const res = await RefreshToken.updateMany(
    { user: userId, revokedAt: null },
    { $set: { revokedAt: new Date(), revokedReason: 'REVOKE_ALL_SESSIONS' } }
  );
  return { revokedCount: res.modifiedCount || 0 };
}

export async function requestPasswordReset({ email }) {
  const user = await User.findOne({ email });
  if (!user) {
    return;
  }

  const rawResetToken = generateRandomToken(32);
  user.passwordResetTokenHash = hashToken(rawResetToken);
  user.passwordResetExpiresAt = new Date(Date.now() + ONE_HOUR_MS);
  await user.save();

  const resetUrl = `${env.CLIENT_URL}/reset-password?token=${rawResetToken}`;
  const mail = buildPasswordResetEmail({ name: user.name, resetUrl });
  await sendEmail({ to: user.email, ...mail });
}

export async function resetPasswordWithToken({ token, password }) {
  const tokenHash = hashToken(token);
  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpiresAt: { $gt: new Date() },
  }).select('+passwordResetTokenHash +passwordResetExpiresAt');

  if (!user) {
    throw ApiError.badRequest('Password reset token is invalid or expired', 'INVALID_RESET_TOKEN');
  }

  user.passwordHash = await bcrypt.hash(password, env.BCRYPT_SALT_ROUNDS);
  user.passwordResetTokenHash = null;
  user.passwordResetExpiresAt = null;
  await user.save();

  // Invalidate all existing refresh sessions on password reset
  await RefreshToken.updateMany(
    { user: user._id, revokedAt: null },
    { $set: { revokedAt: new Date(), revokedReason: 'PASSWORD_RESET' } }
  );
}

export async function verifyEmailWithToken({ token }) {
  const tokenHash = hashToken(token);
  const user = await User.findOne({
    emailVerificationTokenHash: tokenHash,
    emailVerificationExpiresAt: { $gt: new Date() },
  }).select('+emailVerificationTokenHash +emailVerificationExpiresAt');

  if (!user) {
    throw ApiError.badRequest(
      'Verification token is invalid or expired',
      'INVALID_VERIFICATION_TOKEN'
    );
  }

  user.isEmailVerified = true;
  user.emailVerificationTokenHash = null;
  user.emailVerificationExpiresAt = null;
  await user.save();

  return user.toJSON();
}

export async function resendVerificationEmail({ user }) {
  if (user.isEmailVerified) {
    throw ApiError.badRequest('Email address is already verified', 'ALREADY_VERIFIED');
  }

  const rawVerificationToken = generateRandomToken(32);
  user.emailVerificationTokenHash = hashToken(rawVerificationToken);
  user.emailVerificationExpiresAt = new Date(Date.now() + ONE_DAY_MS);
  await user.save();

  const verifyUrl = `${env.CLIENT_URL}/verify-email?token=${rawVerificationToken}`;
  const mail = buildVerificationEmail({ name: user.name, verifyUrl });
  await sendEmail({ to: user.email, ...mail });
}
