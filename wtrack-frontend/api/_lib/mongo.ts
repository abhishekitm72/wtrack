import { MongoClient, type Db } from 'mongodb';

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
  await Promise.all([
    db.collection('users').createIndex({ email: 1 }, { unique: true }),
    db.collection('user_settings').createIndex({ userId: 1 }, { unique: true }),
    db.collection('exercises').createIndex({ userId: 1, id: 1 }, { unique: true }),
    db.collection('exercises').createIndex({ userId: 1, updatedAt: 1 }),
    db.collection('foods').createIndex({ userId: 1, id: 1 }, { unique: true }),
    db.collection('foods').createIndex({ userId: 1, updatedAt: 1 }),
    db.collection('meals').createIndex({ userId: 1, id: 1 }, { unique: true }),
    db.collection('meals').createIndex({ userId: 1, updatedAt: 1 }),
    db.collection('body_stats').createIndex({ userId: 1, id: 1 }, { unique: true }),
    db.collection('body_stats').createIndex({ userId: 1, date: -1 }),
    db.collection('workout_logs').createIndex({ userId: 1, date: 1 }, { unique: true }),
    db.collection('workout_logs').createIndex({ userId: 1, updatedAt: 1 }),
    db.collection('meal_logs').createIndex({ userId: 1, date: 1 }, { unique: true }),
    db.collection('meal_logs').createIndex({ userId: 1, updatedAt: 1 }),
  ]);
}
