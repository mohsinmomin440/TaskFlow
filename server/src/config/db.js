import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import env from './env.js';
import { logger } from './logger.js';

let memoryServer = null;
let supportsTransactions = null;

export async function connectDatabase(customUri) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  let uri = customUri || env.MONGO_URI;

  if (!uri && (env.USE_MEMORY_DB || env.isTest)) {
    memoryServer = await MongoMemoryReplSet.create({
      replSet: { count: 1, storageEngine: 'wiredTiger' },
    });
    uri = memoryServer.getUri();
    logger.info('Started MongoDB Memory Replica Set for local/test execution');
  }

  if (!uri) {
    throw new Error('MONGO_URI is not configured');
  }

  mongoose.set('strictQuery', true);

  await mongoose.connect(uri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10000,
  });

  // Detect replica set support so multi-document transactions work seamlessly on Atlas & ReplSet
  try {
    const admin = mongoose.connection.db.admin();
    const hello = await admin.command({ hello: 1 });
    supportsTransactions = Boolean(hello.setName || hello.msg === 'isdbgrid');
  } catch {
    supportsTransactions = false;
  }

  logger.info({ dbName: mongoose.connection.name, supportsTransactions }, 'Connected to MongoDB');
  return mongoose.connection;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  supportsTransactions = null;
}

export function isTransactionSupported() {
  return Boolean(supportsTransactions);
}

/**
 * Executes a callback inside a MongoDB ACID transaction when connected to a replica set
 * (MongoDB Atlas or MongoMemoryReplSet), and falls back cleanly on standalone local instances.
 */
export async function runInTransaction(work) {
  if (!supportsTransactions) {
    return work(null);
  }

  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}
