import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';

export function validate(schemas = {}) {
  return (req, _res, next) => {
    const errors = {};

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) {
        errors.params = result.error.flatten().fieldErrors;
      } else {
        req.params = result.data;
      }
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        errors.query = result.error.flatten().fieldErrors;
      } else {
        req.query = result.data;
      }
    }

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) {
        errors.body = result.error.flatten().fieldErrors;
      } else {
        req.body = result.data;
      }
    }

    if (Object.keys(errors).length > 0) {
      return next(ApiError.badRequest('Validation failed', 'VALIDATION_ERROR', errors));
    }

    return next();
  };
}

export function validateObjectIdParam(paramName = 'id') {
  return (req, _res, next) => {
    const value = req.params?.[paramName];
    if (!value || !mongoose.Types.ObjectId.isValid(value)) {
      return next(ApiError.badRequest(`Invalid ${paramName} identifier`, 'INVALID_ID'));
    }
    return next();
  };
}
