import mongoose from 'mongoose';
import { INVITABLE_ROLES, INVITATION_STATUSES, WORKSPACE_ROLES } from '../constants/enums.js';

const invitationSchema = new mongoose.Schema(
  {
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
      index: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    role: {
      type: String,
      enum: INVITABLE_ROLES,
      default: WORKSPACE_ROLES.MEMBER,
      required: true,
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(INVITATION_STATUSES),
      default: INVITATION_STATUSES.PENDING,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    acceptedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    respondedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.tokenHash;
        delete ret.__v;
        return ret;
      },
    },
  }
);

invitationSchema.index({ workspace: 1, email: 1, status: 1 });
invitationSchema.index({ email: 1, status: 1 });

export default mongoose.model('Invitation', invitationSchema);
