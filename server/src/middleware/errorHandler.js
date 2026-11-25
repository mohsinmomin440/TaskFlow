import multer from 'multer';
import { ZodError } from 'zod';
import env from '../config/env.js';
import { logger } from '../config/logger.js';
import ApiError from '../utils/ApiError.js';

export function notFoundHandler(req, _res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`, 'ROUTE_NOT_FOUND'));
}

export function errorHandler(err, req, res, _next) {
  let statusCode = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'An unexpected server error occurred';
  let errors;

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
    errors = err.errors;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Validation failed';
    errors = err.flatten().fieldErrors;
  } else if (err instanceof multer.MulterError) {
    statusCode = 400;
    code = err.code === 'LIMIT_FILE_SIZE' ? 'FILE_TOO_LARGE' : 'UPLOAD_ERROR';
    message =
      err.code === 'LIMIT_FILE_SIZE'
        ? `File size exceeds maximum limit of ${Math.round(env.MAX_FILE_SIZE_BYTES / (1024 * 1024))}MB`
        : err.message;
  } else if (err?.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_ID';
    message = `Invalid identifier for field "${err.path}"`;
  } else if (err?.name === 'ValidationError') {
    statusCode = 400;
    code = 'MONGOOSE_VALIDATION_ERROR';
    message = 'Data validation failed';
    errors = Object.fromEntries(
      Object.entries(err.errors || {}).map(([field, detail]) => [field, [detail.message]])
    );
  } else if (err?.code === 11000) {
    statusCode = 409;
    code = 'DUPLICATE_RESOURCE';
    const fields = Object.keys(err.keyPattern || {});
    message = fields.length
      ? `A record with that ${fields.join(', ')} already exists`
      : 'Duplicate resource conflict';
  } else if (err?.type === 'entity.parse.failed') {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Malformed JSON request body';
  }

  if (statusCode >= 500) {
    logger.error(
      {
        err: {
          message: err?.message,
          stack: err?.stack,
          name: err?.name,
        },
        method: req.method,
        url: req.originalUrl,
      },
      'Unhandled server error'
    );
  }

  const response = {
    success: false,
    message,
    code,
  };

  if (errors !== undefined) {
    response.errors = errors;
  }

  if (env.isDev && statusCode >= 500 && err?.stack) {
    response.stack = err.stack;
  }

  return res.status(statusCode).json(response);
}
