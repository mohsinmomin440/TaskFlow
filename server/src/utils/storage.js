import fs from 'node:fs/promises';
import path from 'node:path';
import env from '../config/env.js';
import ApiError from './ApiError.js';
import { generateRandomToken, sha256Buffer } from './crypto.js';

const memoryStore = new Map();

function resolveSafePath(storedName) {
  // Strip any path separators to eliminate directory traversal risks
  const cleanName = path.basename(storedName);
  if (!cleanName || cleanName !== storedName) {
    throw ApiError.badRequest('Invalid stored file identifier', 'INVALID_FILE_NAME');
  }
  const fullPath = path.resolve(env.uploadAbsoluteDir, cleanName);
  if (!fullPath.startsWith(env.uploadAbsoluteDir)) {
    throw ApiError.forbidden('Invalid storage path', 'FORBIDDEN_PATH');
  }
  return fullPath;
}

export async function saveUploadedBuffer({ buffer, originalName }) {
  const ext = path
    .extname(originalName)
    .toLowerCase()
    .replace(/[^.a-z0-9]/g, '');
  const storedName = `${Date.now()}-${generateRandomToken(12)}${ext}`;
  const checksum = sha256Buffer(buffer);

  if (env.UPLOAD_STORAGE_DRIVER === 'memory' || env.isTest) {
    memoryStore.set(storedName, Buffer.from(buffer));
    return {
      storedName,
      storageDriver: 'memory',
      checksum,
    };
  }

  await fs.mkdir(env.uploadAbsoluteDir, { recursive: true });
  const destination = resolveSafePath(storedName);
  await fs.writeFile(destination, buffer);

  return {
    storedName,
    storageDriver: 'local',
    checksum,
  };
}

export async function readStoredFile({ storedName, storageDriver }) {
  if (storageDriver === 'memory') {
    const buffer = memoryStore.get(storedName);
    if (!buffer) {
      throw ApiError.notFound('Attachment binary not found', 'ATTACHMENT_MISSING');
    }
    return buffer;
  }

  const target = resolveSafePath(storedName);
  try {
    return await fs.readFile(target);
  } catch (err) {
    if (err.code === 'ENOENT') {
      throw ApiError.notFound('Attachment file not found on storage', 'ATTACHMENT_MISSING');
    }
    throw err;
  }
}

export async function deleteStoredFile({ storedName, storageDriver }) {
  if (storageDriver === 'memory') {
    memoryStore.delete(storedName);
    return;
  }

  const target = resolveSafePath(storedName);
  try {
    await fs.unlink(target);
  } catch (err) {
    if (err.code !== 'ENOENT') {
      throw err;
    }
  }
}
