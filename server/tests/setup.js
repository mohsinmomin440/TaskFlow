import mongoose from 'mongoose';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { clearRecordedEmails } from '../src/utils/email.js';

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  await connectDatabase();
});

afterEach(async () => {
  clearRecordedEmails();
  if (mongoose.connection.readyState === 1) {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(collections.map((c) => c.deleteMany({})));
  }
});

afterAll(async () => {
  await disconnectDatabase();
});
