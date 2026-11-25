import mongoose from 'mongoose';

const attachmentSchema = new mongoose.Schema(
  {
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
      index: true,
    },
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      required: true,
      index: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    originalName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
    },
    storedName: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },
    mimeType: {
      type: String,
      required: true,
      maxlength: 120,
    },
    size: {
      type: Number,
      required: true,
      min: 1,
    },
    storageDriver: {
      type: String,
      enum: ['local', 'memory'],
      default: 'local',
    },
    checksum: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        // Never expose server filesystem storage internals unnecessarily
        delete ret.storedName;
        delete ret.__v;
        return ret;
      },
    },
  }
);

attachmentSchema.index({ workspace: 1, task: 1, createdAt: -1 });

export default mongoose.model('Attachment', attachmentSchema);
