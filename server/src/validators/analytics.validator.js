import { z } from 'zod';
import { objectIdSchema, optionalDateSchema } from './common.validator.js';

export const analyticsQuerySchema = {
  query: z.object({
    startDate: optionalDateSchema,
    endDate: optionalDateSchema,
    projectId: objectIdSchema.optional(),
  }),
};

export const calendarQuerySchema = {
  query: z.object({
    startDate: optionalDateSchema,
    endDate: optionalDateSchema,
    projectId: objectIdSchema.optional(),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  }),
};

export const notificationsQuerySchema = {
  query: z.object({
    unreadOnly: z
      .enum(['true', 'false'])
      .optional()
      .transform((v) => v === 'true'),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(25),
  }),
};
