import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import ApiError from './ApiError.js';

export function signAccessToken(user) {
  return jwt.sign(
    {
      sub: String(user._id || user.id),
      email: user.email,
      type: 'access',
    },
    env.JWT_ACCESS_SECRET,
    {
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
      issuer: 'taskflow-api',
      audience: 'taskflow-client',
    }
  );
}

export function signRefreshToken({ userId, familyId, tokenId }) {
  return jwt.sign(
    {
      sub: String(userId),
      familyId,
      jti: tokenId,
      type: 'refresh',
    },
    env.JWT_REFRESH_SECRET,
    {
      expiresIn: env.JWT_REFRESH_EXPIRES_IN,
      issuer: 'taskflow-api',
      audience: 'taskflow-client',
    }
  );
}

export function verifyAccessToken(token) {
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      issuer: 'taskflow-api',
      audience: 'taskflow-client',
    });
    if (decoded.type !== 'access') {
      throw ApiError.unauthorized('Invalid token type', 'INVALID_TOKEN');
    }
    return decoded;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err.name === 'TokenExpiredError') {
      throw ApiError.unauthorized('Access token expired', 'TOKEN_EXPIRED');
    }
    throw ApiError.unauthorized('Invalid access token', 'INVALID_TOKEN');
  }
}

export function verifyRefreshToken(token) {
  try {
    const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET, {
      issuer: 'taskflow-api',
      audience: 'taskflow-client',
    });
    if (decoded.type !== 'refresh') {
      throw ApiError.unauthorized('Invalid refresh token type', 'INVALID_REFRESH_TOKEN');
    }
    return decoded;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err.name === 'TokenExpiredError') {
      throw ApiError.unauthorized('Refresh token expired', 'REFRESH_TOKEN_EXPIRED');
    }
    throw ApiError.unauthorized('Invalid refresh token', 'INVALID_REFRESH_TOKEN');
  }
}
