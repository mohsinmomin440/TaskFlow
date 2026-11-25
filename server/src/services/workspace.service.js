import { runInTransaction } from '../config/db.js';
import env from '../config/env.js';
import { INVITATION_STATUSES, NOTIFICATION_TYPES, WORKSPACE_ROLES } from '../constants/enums.js';
import Activity from '../models/Activity.js';
import Attachment from '../models/Attachment.js';
import Comment from '../models/Comment.js';
import Invitation from '../models/Invitation.js';
import Notification from '../models/Notification.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import User from '../models/User.js';
import Workspace from '../models/Workspace.js';
import WorkspaceMember from '../models/WorkspaceMember.js';
import { emitToWorkspace } from '../sockets/index.js';
import { buildWorkspaceInviteEmail } from '../templates/email.templates.js';
import ApiError from '../utils/ApiError.js';
import { generateRandomToken, hashToken } from '../utils/crypto.js';
import { sendEmail } from '../utils/email.js';
import { deleteStoredFile } from '../utils/storage.js';
import { escapeRegex, slugify } from '../utils/strings.js';
import { recordActivity } from './activity.service.js';
import { createNotification } from './notification.service.js';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

async function buildUniqueSlug(name, session = null) {
  const base = slugify(name) || 'workspace';
  let slug = base;
  while (await Workspace.exists({ slug }).session(session)) {
    slug = `${base}-${generateRandomToken(3)}`;
  }
  return slug;
}

export async function listUserWorkspaces(userId) {
  const memberships = await WorkspaceMember.find({ user: userId })
    .populate('workspace')
    .sort({ createdAt: 1 })
    .lean();

  const workspaceIds = memberships.map((m) => m.workspace?._id).filter(Boolean);
  const memberCounts = await WorkspaceMember.aggregate([
    { $match: { workspace: { $in: workspaceIds } } },
    { $group: { _id: '$workspace', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(memberCounts.map((c) => [String(c._id), c.count]));

  return memberships
    .filter((m) => m.workspace && !m.workspace.isArchived)
    .map((m) => ({
      ...m.workspace,
      role: m.role,
      memberCount: countMap.get(String(m.workspace._id)) || 1,
    }));
}

export async function createWorkspace({ userId, name, description }) {
  return runInTransaction(async (session) => {
    const slug = await buildUniqueSlug(name, session);
    const [workspace] = await Workspace.create(
      [
        {
          name,
          slug,
          description: description || '',
          owner: userId,
        },
      ],
      session ? { session } : {}
    );

    await WorkspaceMember.create(
      [
        {
          workspace: workspace._id,
          user: userId,
          role: WORKSPACE_ROLES.OWNER,
        },
      ],
      session ? { session } : {}
    );

    await User.findByIdAndUpdate(
      userId,
      { activeWorkspace: workspace._id },
      session ? { session } : {}
    );

    await recordActivity(
      {
        workspaceId: workspace._id,
        actorId: userId,
        action: 'WORKSPACE_CREATED',
        entityType: 'WORKSPACE',
        entityId: workspace._id,
        summary: `Created workspace "${workspace.name}"`,
      },
      session
    );

    return {
      ...workspace.toJSON(),
      role: WORKSPACE_ROLES.OWNER,
      memberCount: 1,
    };
  });
}

export async function getWorkspaceDetails({ workspace, workspaceRole }) {
  const memberCount = await WorkspaceMember.countDocuments({ workspace: workspace._id });
  return {
    ...workspace.toJSON(),
    role: workspaceRole,
    memberCount,
  };
}

export async function updateWorkspace({ workspace, actorId, data }) {
  if (data.name !== undefined) workspace.name = data.name;
  if (data.description !== undefined) workspace.description = data.description;

  if (data.settings) {
    const current = workspace.settings?.toObject
      ? workspace.settings.toObject()
      : workspace.settings || {};
    workspace.settings = {
      ...current,
      ...data.settings,
    };
  }

  await workspace.save();

  await recordActivity({
    workspaceId: workspace._id,
    actorId,
    action: 'WORKSPACE_UPDATED',
    entityType: 'WORKSPACE',
    entityId: workspace._id,
    summary: `Updated workspace settings for "${workspace.name}"`,
  });

  return workspace.toJSON();
}

export async function deleteWorkspace({ workspace, actorId }) {
  const ownedCount = await WorkspaceMember.countDocuments({
    user: actorId,
    role: WORKSPACE_ROLES.OWNER,
  });

  if (ownedCount <= 1) {
    throw ApiError.badRequest(
      'Cannot delete your only owned workspace. Create or transfer another workspace first.',
      'LAST_OWNED_WORKSPACE'
    );
  }

  const attachments = await Attachment.find({ workspace: workspace._id })
    .select('+storedName')
    .lean();

  await runInTransaction(async (session) => {
    const opts = session ? { session } : {};
    await Promise.all([
      Task.deleteMany({ workspace: workspace._id }, opts),
      Project.deleteMany({ workspace: workspace._id }, opts),
      Comment.deleteMany({ workspace: workspace._id }, opts),
      Attachment.deleteMany({ workspace: workspace._id }, opts),
      Notification.deleteMany({ workspace: workspace._id }, opts),
      Activity.deleteMany({ workspace: workspace._id }, opts),
      Invitation.deleteMany({ workspace: workspace._id }, opts),
      WorkspaceMember.deleteMany({ workspace: workspace._id }, opts),
      Workspace.deleteOne({ _id: workspace._id }, opts),
    ]);

    const fallbackMembership = await WorkspaceMember.findOne({ user: actorId }, null, opts);
    await User.updateMany(
      { activeWorkspace: workspace._id },
      { $set: { activeWorkspace: fallbackMembership?.workspace || null } },
      opts
    );
  });

  await Promise.allSettled(
    attachments.map((att) =>
      deleteStoredFile({ storedName: att.storedName, storageDriver: att.storageDriver })
    )
  );
}

export async function listWorkspaceMembers({ workspaceId }) {
  const members = await WorkspaceMember.find({ workspace: workspaceId })
    .populate('user', 'name email avatar jobTitle isEmailVerified lastLoginAt')
    .sort({ role: 1, joinedAt: 1 })
    .lean();

  return members.map((m) => ({
    _id: m._id,
    role: m.role,
    joinedAt: m.joinedAt,
    user: m.user,
  }));
}

export async function updateWorkspaceMemberRole({ workspaceId, memberId, newRole, actorId }) {
  const member = await WorkspaceMember.findOne({ _id: memberId, workspace: workspaceId }).populate(
    'user',
    'name email'
  );
  if (!member) {
    throw ApiError.notFound('Workspace member not found', 'MEMBER_NOT_FOUND');
  }

  if (member.role === WORKSPACE_ROLES.OWNER && newRole !== WORKSPACE_ROLES.OWNER) {
    const ownerCount = await WorkspaceMember.countDocuments({
      workspace: workspaceId,
      role: WORKSPACE_ROLES.OWNER,
    });
    if (ownerCount <= 1) {
      throw ApiError.badRequest('Workspace must retain at least one OWNER', 'SOLE_OWNER_REQUIRED');
    }
  }

  member.role = newRole;
  await member.save();

  await recordActivity({
    workspaceId,
    actorId,
    action: 'WORKSPACE_ROLE_UPDATED',
    entityType: 'MEMBER',
    entityId: member._id,
    summary: `Updated role for ${member.user?.name || 'member'} to ${newRole}`,
  });

  return {
    _id: member._id,
    role: member.role,
    joinedAt: member.joinedAt,
    user: member.user,
  };
}

export async function removeWorkspaceMember({ workspaceId, memberId, actorId, actorRole }) {
  const member = await WorkspaceMember.findOne({ _id: memberId, workspace: workspaceId }).populate(
    'user',
    'name email activeWorkspace'
  );
  if (!member) {
    throw ApiError.notFound('Workspace member not found', 'MEMBER_NOT_FOUND');
  }

  const isSelf = String(member.user._id) === String(actorId);

  if (member.role === WORKSPACE_ROLES.OWNER) {
    const ownerCount = await WorkspaceMember.countDocuments({
      workspace: workspaceId,
      role: WORKSPACE_ROLES.OWNER,
    });
    if (ownerCount <= 1) {
      throw ApiError.badRequest('Cannot remove the sole workspace owner', 'SOLE_OWNER_REQUIRED');
    }
  }

  if (!isSelf) {
    if (actorRole === WORKSPACE_ROLES.MEMBER) {
      throw ApiError.forbidden('Only admins or owners can remove members', 'ROLE_FORBIDDEN');
    }
    if (actorRole === WORKSPACE_ROLES.ADMIN && member.role !== WORKSPACE_ROLES.MEMBER) {
      throw ApiError.forbidden('Admins can only remove MEMBER accounts', 'ROLE_FORBIDDEN');
    }
  }

  await WorkspaceMember.deleteOne({ _id: member._id });

  // Unassign tasks in this workspace if removed user held them
  await Task.updateMany(
    { workspace: workspaceId, assignee: member.user._id },
    { $set: { assignee: null } }
  );

  if (String(member.user.activeWorkspace) === String(workspaceId)) {
    const another = await WorkspaceMember.findOne({ user: member.user._id });
    await User.findByIdAndUpdate(member.user._id, {
      activeWorkspace: another?.workspace || null,
    });
  }

  await recordActivity({
    workspaceId,
    actorId,
    action: 'WORKSPACE_MEMBER_REMOVED',
    entityType: 'MEMBER',
    entityId: member._id,
    summary: isSelf
      ? `${member.user.name} left the workspace`
      : `Removed ${member.user.name} from workspace`,
  });
}

export async function createWorkspaceInvitation({ workspace, workspaceRole, actor, email, role }) {
  const canInvite =
    workspaceRole === WORKSPACE_ROLES.OWNER ||
    workspaceRole === WORKSPACE_ROLES.ADMIN ||
    (workspace.settings?.allowMemberInvites && role === WORKSPACE_ROLES.MEMBER);

  if (!canInvite) {
    throw ApiError.forbidden(
      'You do not have permission to invite members to this workspace',
      'ROLE_FORBIDDEN'
    );
  }

  const normalizedEmail = email.toLowerCase().trim();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    const alreadyMember = await WorkspaceMember.exists({
      workspace: workspace._id,
      user: existingUser._id,
    });
    if (alreadyMember) {
      throw ApiError.conflict('This user is already a member of the workspace', 'ALREADY_MEMBER');
    }
  }

  // Revoke any previous pending invitation for the same email in this workspace
  await Invitation.updateMany(
    {
      workspace: workspace._id,
      email: normalizedEmail,
      status: INVITATION_STATUSES.PENDING,
    },
    { $set: { status: INVITATION_STATUSES.REVOKED } }
  );

  const rawToken = generateRandomToken(32);
  const invitation = await Invitation.create({
    workspace: workspace._id,
    email: normalizedEmail,
    role,
    tokenHash: hashToken(rawToken),
    invitedBy: actor._id,
    expiresAt: new Date(Date.now() + SEVEN_DAYS_MS),
  });

  const inviteUrl = `${env.CLIENT_URL}/invitations/accept?token=${rawToken}`;
  const mail = buildWorkspaceInviteEmail({
    workspaceName: workspace.name,
    inviterName: actor.name,
    role,
    inviteUrl,
  });
  await sendEmail({ to: normalizedEmail, ...mail });

  if (existingUser) {
    await createNotification({
      workspaceId: workspace._id,
      recipientId: existingUser._id,
      actorId: actor._id,
      type: NOTIFICATION_TYPES.WORKSPACE_INVITE,
      title: `Invitation to ${workspace.name}`,
      message: `${actor.name} invited you to join ${workspace.name} as ${role}`,
      entityType: 'INVITATION',
      entityId: invitation._id,
      link: `/invitations/accept?token=${rawToken}`,
    });
  }

  await recordActivity({
    workspaceId: workspace._id,
    actorId: actor._id,
    action: 'WORKSPACE_INVITATION_SENT',
    entityType: 'MEMBER',
    entityId: invitation._id,
    summary: `Invited ${normalizedEmail} to join as ${role}`,
  });

  return {
    ...invitation.toJSON(),
    inviteToken: env.isTest || env.isDev ? rawToken : undefined,
  };
}

export async function listWorkspaceInvitations({ workspaceId }) {
  return Invitation.find({
    workspace: workspaceId,
    status: INVITATION_STATUSES.PENDING,
    expiresAt: { $gt: new Date() },
  })
    .populate('invitedBy', 'name email')
    .sort({ createdAt: -1 })
    .lean();
}

export async function listUserInvitations({ email }) {
  return Invitation.find({
    email: { $regex: `^${escapeRegex(email.toLowerCase())}$`, $options: 'i' },
    status: INVITATION_STATUSES.PENDING,
    expiresAt: { $gt: new Date() },
  })
    .populate('workspace', 'name slug description')
    .populate('invitedBy', 'name email')
    .sort({ createdAt: -1 })
    .lean();
}

export async function acceptWorkspaceInvitation({ token, user }) {
  const tokenHash = hashToken(token);
  const invitation = await Invitation.findOne({ tokenHash }).select('+tokenHash');

  if (!invitation) {
    throw ApiError.notFound('Invitation not found or invalid', 'INVITATION_NOT_FOUND');
  }
  if (invitation.status !== INVITATION_STATUSES.PENDING) {
    throw ApiError.badRequest(
      `Invitation has already been ${invitation.status.toLowerCase()}`,
      'INVITATION_NOT_PENDING'
    );
  }
  if (invitation.expiresAt.getTime() <= Date.now()) {
    invitation.status = INVITATION_STATUSES.EXPIRED;
    await invitation.save();
    throw ApiError.badRequest('Invitation has expired', 'INVITATION_EXPIRED');
  }
  if (invitation.email.toLowerCase() !== user.email.toLowerCase()) {
    throw ApiError.forbidden(
      'This invitation was issued to a different email address',
      'INVITATION_EMAIL_MISMATCH'
    );
  }

  const result = await runInTransaction(async (session) => {
    const opts = session ? { session } : {};
    const existingMember = await WorkspaceMember.findOne(
      { workspace: invitation.workspace, user: user._id },
      null,
      opts
    );

    let member = existingMember;
    if (!member) {
      const [created] = await WorkspaceMember.create(
        [
          {
            workspace: invitation.workspace,
            user: user._id,
            role: invitation.role,
            invitedBy: invitation.invitedBy,
          },
        ],
        opts
      );
      member = created;
    }

    invitation.status = INVITATION_STATUSES.ACCEPTED;
    invitation.acceptedBy = user._id;
    invitation.respondedAt = new Date();
    await invitation.save(opts);

    await User.findByIdAndUpdate(user._id, { activeWorkspace: invitation.workspace }, opts);

    await recordActivity(
      {
        workspaceId: invitation.workspace,
        actorId: user._id,
        action: 'WORKSPACE_MEMBER_ADDED',
        entityType: 'MEMBER',
        entityId: member._id,
        summary: `${user.name} joined the workspace`,
      },
      session
    );

    return member;
  });

  const workspace = await Workspace.findById(invitation.workspace).lean();
  emitToWorkspace(invitation.workspace, 'workspace:memberAdded', {
    workspaceId: String(invitation.workspace),
    member: {
      _id: result._id,
      role: result.role,
      joinedAt: result.joinedAt,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        jobTitle: user.jobTitle,
      },
    },
  });

  return { workspace, membership: result };
}

export async function rejectWorkspaceInvitation({ token, user }) {
  const tokenHash = hashToken(token);
  const invitation = await Invitation.findOne({ tokenHash }).select('+tokenHash');

  if (!invitation) {
    throw ApiError.notFound('Invitation not found', 'INVITATION_NOT_FOUND');
  }
  if (invitation.status !== INVITATION_STATUSES.PENDING) {
    throw ApiError.badRequest('Invitation is no longer pending', 'INVITATION_NOT_PENDING');
  }
  if (invitation.email.toLowerCase() !== user.email.toLowerCase()) {
    throw ApiError.forbidden(
      'This invitation was issued to a different email address',
      'INVITATION_EMAIL_MISMATCH'
    );
  }

  invitation.status = INVITATION_STATUSES.REJECTED;
  invitation.respondedAt = new Date();
  await invitation.save();
  return invitation.toJSON();
}

export async function revokeWorkspaceInvitation({ workspaceId, invitationId }) {
  const invitation = await Invitation.findOneAndUpdate(
    { _id: invitationId, workspace: workspaceId, status: INVITATION_STATUSES.PENDING },
    { $set: { status: INVITATION_STATUSES.REVOKED } },
    { new: true }
  );
  if (!invitation) {
    throw ApiError.notFound('Pending invitation not found', 'INVITATION_NOT_FOUND');
  }
  return invitation.toJSON();
}
