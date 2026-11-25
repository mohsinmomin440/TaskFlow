import { z } from 'zod';
import {
  INVITABLE_ROLES,
  TASK_PRIORITY_LIST,
  TASK_STATUS_LIST,
  WORKSPACE_ROLE_LIST,
} from '../constants/enums.js';

export const createWorkspaceSchema = {
  body: z.object({
    name: z.string().trim().min(2, 'Workspace name must be at least 2 characters').max(80),
    description: z.string().trim().max(500).optional().default(''),
  }),
};

export const updateWorkspaceSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(80).optional(),
    description: z.string().trim().max(500).optional(),
    settings: z
      .object({
        defaultTaskPriority: z.enum(TASK_PRIORITY_LIST).optional(),
        allowMemberInvites: z.boolean().optional(),
        kanbanColumns: z
          .array(
            z.object({
              key: z.enum(TASK_STATUS_LIST),
              label: z.string().trim().min(1).max(40),
              wipLimit: z.number().int().min(1).max(200).nullable().optional(),
            })
          )
          .min(1)
          .max(4)
          .optional(),
      })
      .optional(),
  }),
};

export const updateMemberRoleSchema = {
  body: z.object({
    role: z.enum(WORKSPACE_ROLE_LIST),
  }),
};

export const createInvitationSchema = {
  body: z.object({
    email: z.string().trim().email('Valid email is required').toLowerCase(),
    role: z.enum(INVITABLE_ROLES).default('MEMBER'),
  }),
};
