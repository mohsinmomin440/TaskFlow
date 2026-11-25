import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverRoot = path.resolve(__dirname, '..', '..');

dotenv.config({ path: path.join(serverRoot, '.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';
const isTest = nodeEnv === 'test';
const useMemoryDb = process.env.USE_MEMORY_DB === 'true';

const ephemeralAccessSecret =
  isTest || (!isProd && useMemoryDb) ? crypto.randomBytes(48).toString('hex') : undefined;
const ephemeralRefreshSecret =
  isTest || (!isProd && useMemoryDb) ? crypto.randomBytes(48).toString('hex') : undefined;

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    APP_NAME: z.string().min(1).default('TaskFlow'),
    CLIENT_URL: z.string().url().default('http://localhost:5173'),
    CORS_ORIGINS: z.string().default('http://localhost:5173'),
    MONGO_URI: z.string().optional().default(''),
    USE_MEMORY_DB: z
      .string()
      .optional()
      .default('false')
      .transform((val) => val === 'true'),
    JWT_ACCESS_SECRET: z
      .string()
      .min(32, 'JWT_ACCESS_SECRET must be at least 32 characters')
      .optional(),
    JWT_REFRESH_SECRET: z
      .string()
      .min(32, 'JWT_REFRESH_SECRET must be at least 32 characters')
      .optional(),
    JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
    JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
    COOKIE_DOMAIN: z.string().optional().default(''),
    COOKIE_SECURE: z
      .string()
      .optional()
      .transform((val) => (val !== undefined ? val === 'true' : isProd)),
    COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default(isProd ? 'none' : 'lax'),
    BCRYPT_SALT_ROUNDS: z.coerce
      .number()
      .int()
      .min(4)
      .max(15)
      .default(isTest ? 4 : 12),
    EMAIL_TRANSPORT: z.enum(['console', 'smtp']).default('console'),
    SMTP_HOST: z.string().optional().default(''),
    SMTP_PORT: z.coerce.number().int().default(587),
    SMTP_SECURE: z
      .string()
      .optional()
      .default('false')
      .transform((val) => val === 'true'),
    SMTP_USER: z.string().optional().default(''),
    SMTP_PASS: z.string().optional().default(''),
    EMAIL_FROM: z.string().default('TaskFlow <no-reply@taskflow.local>'),
    UPLOAD_STORAGE_DRIVER: z.enum(['local', 'memory']).default('local'),
    UPLOAD_DIR: z.string().default('uploads'),
    MAX_FILE_SIZE_BYTES: z.coerce
      .number()
      .int()
      .positive()
      .default(5 * 1024 * 1024),
    ENABLE_JOBS: z
      .string()
      .optional()
      .default(isTest ? 'false' : 'true')
      .transform((val) => val === 'true'),
    REMINDER_CRON_INTERVAL_MS: z.coerce.number().int().min(5000).default(60000),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === 'production') {
      if (data.USE_MEMORY_DB) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['USE_MEMORY_DB'],
          message: 'USE_MEMORY_DB cannot be enabled in production',
        });
      }
      if (!data.MONGO_URI) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['MONGO_URI'],
          message: 'MONGO_URI is required in production',
        });
      }
      if (!data.JWT_ACCESS_SECRET) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['JWT_ACCESS_SECRET'],
          message: 'JWT_ACCESS_SECRET is required in production',
        });
      }
      if (!data.JWT_REFRESH_SECRET) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['JWT_REFRESH_SECRET'],
          message: 'JWT_REFRESH_SECRET is required in production',
        });
      }
    } else if (!data.USE_MEMORY_DB && data.NODE_ENV === 'development' && !data.MONGO_URI) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['MONGO_URI'],
        message: 'Set MONGO_URI in server/.env or run with USE_MEMORY_DB=true for local memory DB',
      });
    }
  });

const rawInput = {
  ...process.env,
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET || ephemeralAccessSecret,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || ephemeralRefreshSecret,
};

const parsed = envSchema.safeParse(rawInput);

if (!parsed.success) {
  console.error('Invalid server environment configuration:', parsed.error.flatten().fieldErrors);
  throw new Error('Environment validation failed');
}

const config = {
  ...parsed.data,
  isProd,
  isTest,
  isDev: parsed.data.NODE_ENV === 'development',
  serverRoot,
  uploadAbsoluteDir: path.resolve(serverRoot, parsed.data.UPLOAD_DIR),
  corsOrigins: parsed.data.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};

export default config;
