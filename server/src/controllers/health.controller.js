import mongoose from 'mongoose';
import env from '../config/env.js';
import { sendSuccess } from '../utils/apiResponse.js';

export function getHealth(_req, res) {
  const dbReady = mongoose.connection.readyState === 1;
  return sendSuccess(res, {
    statusCode: dbReady ? 200 : 503,
    message: dbReady ? 'TaskFlow API is healthy' : 'Database connection unavailable',
    data: {
      status: dbReady ? 'ok' : 'degraded',
      environment: env.NODE_ENV,
      database: dbReady ? 'connected' : 'disconnected',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
}
