import mongoose from 'mongoose';
import { PROJECT_STATUSES, PROJECT_STATUS_LIST } from '../constants/enums.js';

const projectSchema = new mongoose.Schema(
  {
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    key: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 10,
      default: 'PRJ',
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 2000,
    },
    status: {
      type: String,
      enum: PROJECT_STATUS_LIST,
      default: PROJECT_STATUSES.ACTIVE,
    },
    color: {
      type: String,
      default: '#8B7CFF',
      maxlength: 20,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    startDate: {
      type: Date,
      default: null,
    },
    dueDate: {
      type: Date,
      default: null,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
    archivedAt: {
      type: Date,
      default: null,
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

projectSchema.index({ workspace: 1, name: 1 }, { unique: true });
projectSchema.index({ workspace: 1, isArchived: 1, status: 1 });

export default mongoose.model('Project', projectSchema);
