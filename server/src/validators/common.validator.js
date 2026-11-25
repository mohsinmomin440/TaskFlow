import mongoose from 'mongoose';
import { z } from 'zod';

export const objectIdSchema = z
  .string()
  .trim()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), {
    message: 'Invalid identifier format',
  });

export const nullableObjectIdSchema = z
  .union([objectIdSchema, z.literal(''), z.null()])
  .transform((val) => (val === '' ? null : val));

export const optionalDateSchema = z
  .union([
    z.string().datetime({ offset: true }),
    z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    z.date(),
    z.literal(''),
    z.null(),
  ])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === '' || val === null) return null;
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? null : d;
  });

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
