import bcrypt from 'bcryptjs';
import env from '../config/env.js';
import RefreshToken from '../models/RefreshToken.js';
import User from '../models/User.js';
import WorkspaceMember from '../models/WorkspaceMember.js';
import ApiError from '../utils/ApiError.js';
import { recordActivity } from './activity.service.js';

export async function getUserProfile(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw ApiError.notFound('User not found', 'USER_NOT_FOUND');
  }
  return user.toJSON();
}

export async function updateUserProfile(userId, data) {
  const user = await User.findById(userId);
  if (!user) {
    throw ApiError.notFound('User not found', 'USER_NOT_FOUND');
  }

  if (data.activeWorkspace) {
    const isMember = await WorkspaceMember.exists({
      workspace: data.activeWorkspace,
      user: userId,
    });
    if (!isMember) {
      throw ApiError.forbidden(
        'Cannot switch to a workspace you do not belong to',
        'WORKSPACE_FORBIDDEN'
      );
    }
    user.activeWorkspace = data.activeWorkspace;
  }

  if (data.name !== undefined) user.name = data.name;
  if (data.jobTitle !== undefined) user.jobTitle = data.jobTitle;
  if (data.bio !== undefined) user.bio = data.bio;
  if (data.avatar !== undefined) user.avatar = data.avatar;

  if (data.preferences) {
    const currentPrefs = user.preferences?.toObject
      ? user.preferences.toObject()
      : user.preferences || {};
    user.preferences = {
      ...currentPrefs,
      ...data.preferences,
      notifications: {
        ...(currentPrefs.notifications || {}),
        ...(data.preferences.notifications || {}),
      },
    };
  }

  await user.save();
  return user.toJSON();
}

export async function changeUserPassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) {
    throw ApiError.notFound('User not found', 'USER_NOT_FOUND');
  }

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    throw ApiError.badRequest('Current password is incorrect', 'INVALID_CURRENT_PASSWORD');
  }

  user.passwordHash = await bcrypt.hash(newPassword, env.BCRYPT_SALT_ROUNDS);
  await user.save();

  // Revoke active refresh sessions when password changes
  await RefreshToken.updateMany(
    { user: user._id, revokedAt: null },
    { $set: { revokedAt: new Date(), revokedReason: 'PASSWORD_CHANGED' } }
  );

  if (user.activeWorkspace) {
    await recordActivity({
      workspaceId: user.activeWorkspace,
      actorId: user._id,
      action: 'SECURITY_PASSWORD_CHANGED',
      entityType: 'AUTH',
      entityId: user._id,
      summary: `${user.name} updated their account password`,
    });
  }
}
