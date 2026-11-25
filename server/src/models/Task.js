import mongoose from 'mongoose';
import {
  RECURRENCE_FREQUENCIES,
  TASK_PRIORITIES,
  TASK_PRIORITY_LIST,
  TASK_STATUSES,
  TASK_STATUS_LIST,
} from '../constants/enums.js';

const subtaskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 200,
    },
    completed: {
      type: Boolean,
      default: false,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { _id: true }
);

const checklistItemSchema = new mongoose.Schema(
  {
    label: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    checked: {
      type: Boolean,
      default: false,
    },
  },
  { _id: true }
);

const taskSchema = new mongoose.Schema(
  {
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
      index: true,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      default: null,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 200,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 5000,
    },
    status: {
      type: String,
      enum: TASK_STATUS_LIST,
      default: TASK_STATUSES.TODO,
    },
    priority: {
      type: String,
      enum: TASK_PRIORITY_LIST,
      default: TASK_PRIORITIES.MEDIUM,
    },
    position: {
      type: Number,
      default: 0,
    },
    startDate: {
      type: Date,
      default: null,
    },
    dueDate: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    tags: [
      {
        type: String,
        trim: true,
        maxlength: 32,
      },
    ],
    subtasks: {
      type: [subtaskSchema],
      default: [],
    },
    checklist: {
      type: [checklistItemSchema],
      default: [],
    },
    recurrence: {
      enabled: { type: Boolean, default: false },
      frequency: {
        type: String,
        enum: RECURRENCE_FREQUENCIES,
        default: 'NONE',
      },
      interval: { type: Number, min: 1, max: 365, default: 1 },
      nextSpawnedTaskId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Task',
        default: null,
      },
    },
    reminder: {
      enabled: { type: Boolean, default: true },
      hoursBefore: { type: Number, min: 1, max: 168, default: 24 },
      dueReminderSentAt: { type: Date, default: null },
      overdueAlertSentAt: { type: Date, default: null },
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
    archivedAt: {
      type: Date,
      default: null,
    },
    commentCount: {
      type: Number,
      default: 0,
    },
    attachmentCount: {
      type: Number,
      default: 0,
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

taskSchema.index({ workspace: 1, isArchived: 1, status: 1, position: 1 });
taskSchema.index({ workspace: 1, project: 1, isArchived: 1 });
taskSchema.index({ workspace: 1, assignee: 1, status: 1, dueDate: 1 });
taskSchema.index({ workspace: 1, dueDate: 1, status: 1 });

export default mongoose.model('Task', taskSchema);
