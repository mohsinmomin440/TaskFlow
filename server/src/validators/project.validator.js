import { z } from 'zod';
import { PROJECT_STATUS_LIST } from '../constants/enums.js';
import { objectIdSchema, optionalDateSchema } from './common.validator.js';

export const listProjectsSchema = {
  query: z.object({
    status: z.enum(PROJECT_STATUS_LIST).optional(),
    archived: z
      .enum(['true', 'false'])
      .optional()
      .transform((v) => (v === undefined ? false : v === 'true')),
    search: z.string().trim().max(100).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
};

export const createProjectSchema = {
  body: z.object({
    name: z.string().trim().min(2, 'Project name must be at least 2 characters').max(100),
    key: z.string().trim().min(1).max(10).optional(),
    description: z.string().trim().max(2000).optional().default(''),
    status: z.enum(PROJECT_STATUS_LIST).optional().default('ACTIVE'),
    color: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/, 'Color must be a valid hex code')
      .optional()
      .default('#8B7CFF'),
    members: z.array(objectIdSchema).optional().default([]),
    startDate: optionalDateSchema,
    dueDate: optionalDateSchema,
  }),
};

export const updateProjectSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(100).optional(),
    key: z.string().trim().min(1).max(10).optional(),
    description: z.string().trim().max(2000).optional(),
    status: z.enum(PROJECT_STATUS_LIST).optional(),
    color: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/)
      .optional(),
    members: z.array(objectIdSchema).optional(),
    startDate: optionalDateSchema,
    dueDate: optionalDateSchema,
    isArchived: z.boolean().optional(),
  }),
};
