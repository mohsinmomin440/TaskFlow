import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema(
  {
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
      index: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    action: {
      type: String,
      required: true,
      maxlength: 80,
    },
    entityType: {
      type: String,
      enum: ['TASK', 'PROJECT', 'WORKSPACE', 'COMMENT', 'ATTACHMENT', 'MEMBER', 'AUTH'],
      required: true,
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      default: null,
    },
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      default: null,
    },
    summary: {
      type: String,
      required: true,
      maxlength: 300,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

activitySchema.index({ workspace: 1, createdAt: -1 });
activitySchema.index({ workspace: 1, task: 1, createdAt: -1 });
activitySchema.index({ workspace: 1, project: 1, createdAt: -1 });

export default mongoose.model('Activity', activitySchema);
