import mongoose from 'mongoose';

const notificationPreferencesSchema = new mongoose.Schema(
  {
    taskAssigned: { type: Boolean, default: true },
    taskCompleted: { type: Boolean, default: true },
    commentAdded: { type: Boolean, default: true },
    dueReminder: { type: Boolean, default: true },
    overdueAlert: { type: Boolean, default: true },
    workspaceInvite: { type: Boolean, default: true },
    projectUpdated: { type: Boolean, default: true },
  },
  { _id: false }
);

const userPreferencesSchema = new mongoose.Schema(
  {
    theme: { type: String, enum: ['dark', 'midnight'], default: 'dark' },
    compactMode: { type: Boolean, default: false },
    dateFormat: {
      type: String,
      enum: ['MMM d, yyyy', 'yyyy-MM-dd', 'dd/MM/yyyy'],
      default: 'MMM d, yyyy',
    },
    weekStartsOn: { type: Number, enum: [0, 1], default: 1 },
    timezone: { type: String, default: 'UTC', maxlength: 64 },
    notifications: { type: notificationPreferencesSchema, default: () => ({}) },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 160,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    avatar: {
      type: String,
      default: '',
      maxlength: 500,
    },
    jobTitle: {
      type: String,
      default: '',
      trim: true,
      maxlength: 80,
    },
    bio: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationTokenHash: {
      type: String,
      select: false,
      default: null,
    },
    emailVerificationExpiresAt: {
      type: Date,
      select: false,
      default: null,
    },
    passwordResetTokenHash: {
      type: String,
      select: false,
      default: null,
    },
    passwordResetExpiresAt: {
      type: Date,
      select: false,
      default: null,
    },
    activeWorkspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      default: null,
    },
    preferences: {
      type: userPreferencesSchema,
      default: () => ({}),
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.emailVerificationTokenHash;
        delete ret.emailVerificationExpiresAt;
        delete ret.passwordResetTokenHash;
        delete ret.passwordResetExpiresAt;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export default mongoose.model('User', userSchema);
