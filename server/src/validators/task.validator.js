import { z } from 'zod';
import {
  RECURRENCE_FREQUENCIES,
  TASK_PRIORITY_LIST,
  TASK_STATUS_LIST,
} from '../constants/enums.js';
import { nullableObjectIdSchema, objectIdSchema, optionalDateSchema } from './common.validator.js';

const subtaskInputSchema = z.object({
  title: z.string().trim().min(1).max(200),
  completed: z.boolean().optional().default(false),
  order: z.number().int().min(0).optional().default(0),
});

const checklistInputSchema = z.object({
  label: z.string().trim().min(1).max(200),
  checked: z.boolean().optional().default(false),
});

const recurrenceInputSchema = z.object({
  enabled: z.boolean().default(false),
  frequency: z.enum(RECURRENCE_FREQUENCIES).default('NONE'),
  interval: z.number().int().min(1).max(365).default(1),
});

const reminderInputSchema = z.object({
  enabled: z.boolean().default(true),
  hoursBefore: z.number().int().min(1).max(168).default(24),
});

export const listTasksSchema = {
  query: z.object({
    projectId: objectIdSchema.optional(),
    status: z.enum(TASK_STATUS_LIST).optional(),
    priority: z.enum(TASK_PRIORITY_LIST).optional(),
    assignee: z.union([objectIdSchema, z.literal('me'), z.literal('unassigned')]).optional(),
    tag: z.string().trim().max(32).optional(),
    search: z.string().trim().max(120).optional(),
    archived: z
      .enum(['true', 'false'])
      .optional()
      .transform((v) => (v === undefined ? false : v === 'true')),
    overdue: z
      .enum(['true', 'false'])
      .optional()
      .transform((v) => v === 'true'),
    dueFrom: optionalDateSchema,
    dueTo: optionalDateSchema,
    sortBy: z
      .enum(['createdAt', 'updatedAt', 'dueDate', 'priority', 'position', 'title'])
      .default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).default('desc'),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(200).default(25),
  }),
};

export const createTaskSchema = {
  body: z.object({
    title: z.string().trim().min(1, 'Task title is required').max(200),
    description: z.string().trim().max(5000).optional().default(''),
    status: z.enum(TASK_STATUS_LIST).optional().default('TODO'),
    priority: z.enum(TASK_PRIORITY_LIST).optional().default('MEDIUM'),
    project: nullableObjectIdSchema.optional(),
    assignee: nullableObjectIdSchema.optional(),
    startDate: optionalDateSchema,
    dueDate: optionalDateSchema,
    tags: z.array(z.string().trim().min(1).max(32)).max(15).optional().default([]),
    subtasks: z.array(subtaskInputSchema).max(50).optional().default([]),
    checklist: z.array(checklistInputSchema).max(50).optional().default([]),
    recurrence: recurrenceInputSchema.optional(),
    reminder: reminderInputSchema.optional(),
    position: z.number().min(0).optional(),
  }),
};

export const updateTaskSchema = {
  body: z.object({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().max(5000).optional(),
    status: z.enum(TASK_STATUS_LIST).optional(),
    priority: z.enum(TASK_PRIORITY_LIST).optional(),
    project: nullableObjectIdSchema.optional(),
    assignee: nullableObjectIdSchema.optional(),
    startDate: optionalDateSchema,
    dueDate: optionalDateSchema,
    tags: z.array(z.string().trim().min(1).max(32)).max(15).optional(),
    checklist: z.array(checklistInputSchema).max(50).optional(),
    recurrence: recurrenceInputSchema.optional(),
    reminder: reminderInputSchema.optional(),
    isArchived: z.boolean().optional(),
    position: z.number().min(0).optional(),
  }),
};

export const updateTaskStatusSchema = {
  body: z.object({
    status: z.enum(TASK_STATUS_LIST),
    position: z.number().min(0).optional(),
  }),
};

export const bulkTaskSchema = {
  body: z.object({
    taskIds: z.array(objectIdSchema).min(1).max(100),
    action: z.enum(['UPDATE_STATUS', 'UPDATE_PRIORITY', 'ARCHIVE', 'RESTORE', 'DELETE']),
    status: z.enum(TASK_STATUS_LIST).optional(),
    priority: z.enum(TASK_PRIORITY_LIST).optional(),
  }),
};

export const createSubtaskSchema = {
  body: z.object({
    title: z.string().trim().min(1, 'Subtask title is required').max(200),
  }),
};

export const updateSubtaskSchema = {
  body: z.object({
    title: z.string().trim().min(1).max(200).optional(),
    completed: z.boolean().optional(),
    order: z.number().int().min(0).optional(),
  }),
};

export const createCommentSchema = {
  body: z.object({
    body: z.string().trim().min(1, 'Comment cannot be empty').max(2000),
    parentComment: nullableObjectIdSchema.optional(),
  }),
};
