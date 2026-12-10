import { MongoClient, type Db } from 'mongodb';
import { SYNC_COLLECTIONS } from './syncValidation.js';

const globalForMongo = globalThis as typeof globalThis & {
  __wtrackMongoClientPromise?: Promise<MongoClient>;
  __wtrackIndexesReady?: boolean;
};

function getMongoUri(): string {
  const uri =
    process.env.MONGODB_URI ||
    process.env.STORAGE_URL ||
    process.env.MONGODB_URL;
  if (!uri) {
    throw new Error('MONGODB_URI (or STORAGE_URL) environment variable is not configured.');
  }
  return uri;
}

export async function getDb(): Promise<Db> {
  if (!globalForMongo.__wtrackMongoClientPromise) {
    const client = new MongoClient(getMongoUri(), {
      maxPoolSize: 5,
      minPoolSize: 0,
      serverSelectionTimeoutMS: 5000,
    });
    globalForMongo.__wtrackMongoClientPromise = client.connect();
  }

  const client = await globalForMongo.__wtrackMongoClientPromise;
  const dbName = process.env.MONGODB_DB_NAME || 'wtrack';
  const db = client.db(dbName);

  if (!globalForMongo.__wtrackIndexesReady) {
    await ensureIndexes(db);
    globalForMongo.__wtrackIndexesReady = true;
  }

  return db;
}

async function ensureIndexes(db: Db): Promise<void> {
  const recordIndexes = Object.values(SYNC_COLLECTIONS).flatMap((name) => [
    // Unique per user: also what makes "keep the newer copy" upserts safe (see syncStore.ts)
    db.collection(name).createIndex({ userId: 1, id: 1 }, { unique: true }),
    db.collection(name).createIndex({ userId: 1, syncedAt: 1 }),
  ]);

  await Promise.all([
    db.collection('users').createIndex({ email: 1 }, { unique: true }),
    db.collection('users').createIndex({ userId: 1 }, { unique: true }),
    db.collection('user_settings').createIndex({ userId: 1 }, { unique: true }),
    ...recordIndexes,
    db.collection('body_stats').createIndex({ userId: 1, date: -1 }),
    db.collection('rate_limits').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    // Schema-1 collections, read once per user by the migration in syncLegacy.ts
    db.collection('workout_logs').createIndex({ userId: 1, date: 1 }, { unique: true }),
    db.collection('meal_logs').createIndex({ userId: 1, date: 1 }, { unique: true }),
  ]);
}
