import { z } from 'zod';
import { objectIdSchema } from './common.validator.js';

export const updateProfileSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(80).optional(),
    jobTitle: z.string().trim().max(80).optional(),
    bio: z.string().trim().max(500).optional(),
    avatar: z.string().trim().max(500).optional(),
    activeWorkspace: objectIdSchema.optional(),
    preferences: z
      .object({
        theme: z.enum(['dark', 'midnight']).optional(),
        compactMode: z.boolean().optional(),
        dateFormat: z.enum(['MMM d, yyyy', 'yyyy-MM-dd', 'dd/MM/yyyy']).optional(),
        weekStartsOn: z.union([z.literal(0), z.literal(1)]).optional(),
        timezone: z.string().trim().max(64).optional(),
        notifications: z
          .object({
            taskAssigned: z.boolean().optional(),
            taskCompleted: z.boolean().optional(),
            commentAdded: z.boolean().optional(),
            dueReminder: z.boolean().optional(),
            overdueAlert: z.boolean().optional(),
            workspaceInvite: z.boolean().optional(),
            projectUpdated: z.boolean().optional(),
          })
          .optional(),
      })
      .optional(),
  }),
};

export const changePasswordSchema = {
  body: z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .max(128)
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
      .regex(/[0-9]/, 'Password must contain at least one number'),
  }),
};
