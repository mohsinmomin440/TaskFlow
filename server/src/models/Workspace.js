import mongoose from 'mongoose';
import {
  DEFAULT_KANBAN_COLUMNS,
  TASK_PRIORITY_LIST,
  TASK_PRIORITIES,
  TASK_STATUS_LIST,
} from '../constants/enums.js';

const kanbanColumnSchema = new mongoose.Schema(
  {
    key: { type: String, enum: TASK_STATUS_LIST, required: true },
    label: { type: String, required: true, trim: true, maxlength: 40 },
    wipLimit: { type: Number, default: null, min: 1, max: 200 },
  },
  { _id: false }
);

const workspaceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    settings: {
      defaultTaskPriority: {
        type: String,
        enum: TASK_PRIORITY_LIST,
        default: TASK_PRIORITIES.MEDIUM,
      },
      allowMemberInvites: {
        type: Boolean,
        default: false,
      },
      kanbanColumns: {
        type: [kanbanColumnSchema],
        default: () => DEFAULT_KANBAN_COLUMNS.map((c) => ({ ...c })),
      },
    },
    isArchived: {
      type: Boolean,
      default: false,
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

export default mongoose.model('Workspace', workspaceSchema);
