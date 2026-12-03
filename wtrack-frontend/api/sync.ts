import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { AnyBulkWriteOperation, Document } from 'mongodb';
import { getSessionUser } from './_lib/auth.js';
import { getDb } from './_lib/mongo.js';

interface SyncPayload {
  userSettings?: Record<string, unknown> | null;
  exercises?: Array<Record<string, unknown>>;
  foods?: Array<Record<string, unknown>>;
  meals?: Array<Record<string, unknown>>;
  bodyStats?: Array<Record<string, unknown>>;
  workoutLogs?: Array<Record<string, unknown>>;
  mealLogs?: Array<Record<string, unknown>>;
  deletedIds?: {
    exercises?: string[];
    foods?: string[];
    meals?: string[];
    bodyStats?: string[];
  };
}

function buildEntityBulkOps(
  userId: string,
  upserts: Array<Record<string, unknown>> = [],
  deletes: string[] = [],
): AnyBulkWriteOperation<Document>[] {
  const ops: AnyBulkWriteOperation<Document>[] = [];

  for (const item of upserts) {
    const id = typeof item.id === 'string' ? item.id : null;
    if (!id) continue;
    const { _id: _omit, ...rest } = item;
    ops.push({
      updateOne: {
        filter: { userId, id },
        update: { $set: { ...rest, userId, deleted: false } },
        upsert: true,
      },
    });
  }

  if (deletes.length > 0) {
    const now = new Date().toISOString();
    ops.push({
      updateMany: {
        filter: { userId, id: { $in: deletes } },
        update: { $set: { deleted: true, updatedAt: now } },
      },
    });
  }

  return ops;
}

function buildDateLogBulkOps(
  userId: string,
  logs: Array<Record<string, unknown>> = [],
): AnyBulkWriteOperation<Document>[] {
  const ops: AnyBulkWriteOperation<Document>[] = [];
  for (const log of logs) {
    const date = typeof log.date === 'string' ? log.date : null;
    if (!date) continue;
    const { _id: _omit, ...rest } = log;
    ops.push({
      updateOne: {
        filter: { userId, date },
        update: { $set: { ...rest, userId } },
        upsert: true,
      },
    });
  }
  return ops;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const user = getSessionUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  try {
    const db = await getDb();
    const { userId } = user;

    if (req.method === 'GET') {
      const since = typeof req.query.since === 'string' && req.query.since ? req.query.since : null;
      const filter: Document = since
        ? { userId, updatedAt: { $gt: since } }
        : { userId };

      const projection = { _id: 0, userId: 0 };
      const [
        userSettings,
        exercises,
        foods,
        meals,
        bodyStats,
        workoutLogs,
        mealLogs,
      ] = await Promise.all([
        db.collection('user_settings').findOne(filter, { projection }),
        db.collection('exercises').find(filter, { projection }).toArray(),
        db.collection('foods').find(filter, { projection }).toArray(),
        db.collection('meals').find(filter, { projection }).toArray(),
        db.collection('body_stats').find(filter, { projection }).toArray(),
        db.collection('workout_logs').find(filter, { projection }).toArray(),
        db.collection('meal_logs').find(filter, { projection }).toArray(),
      ]);

      let resolvedUserSettings: Record<string, unknown> | null = userSettings ?? null;
      if (!since && (!resolvedUserSettings || !resolvedUserSettings.profile)) {
        const account = await db.collection('users').findOne(
          { userId },
          { projection: { name: 1, email: 1, dateOfBirth: 1, gender: 1 } },
        );
        if (account) {
          const dob = typeof account.dateOfBirth === 'string' ? account.dateOfBirth : null;
          let age: number | null = null;
          if (dob) {
            const parsedDob = new Date(dob);
            if (!Number.isNaN(parsedDob.getTime())) {
              const today = new Date();
              let years = today.getFullYear() - parsedDob.getFullYear();
              const m = today.getMonth() - parsedDob.getMonth();
              if (m < 0 || (m === 0 && today.getDate() < parsedDob.getDate())) {
                years -= 1;
              }
              if (years >= 10 && years <= 120) age = years;
            }
          }
          const now = new Date().toISOString();
          resolvedUserSettings = {
            ...(resolvedUserSettings ?? {}),
            profile: {
              id: 'active',
              name: String(account.name ?? ''),
              dateOfBirth: dob,
              gender: typeof account.gender === 'string' ? account.gender : null,
              age,
              heightCm: null,
              mobileNumber: '',
              email: String(account.email ?? ''),
              updatedAt: now,
            },
          };
        }
      }

      return res.status(200).json({
        serverTime: new Date().toISOString(),
        userSettings: resolvedUserSettings,
        exercises,
        foods,
        meals,
        bodyStats,
        workoutLogs,
        mealLogs,
      });
    }

    if (req.method === 'POST') {
      const body = (req.body ?? {}) as SyncPayload;
      const tasks: Promise<unknown>[] = [];

      if (body.userSettings && typeof body.userSettings === 'object') {
        const { _id: _omit, ...rest } = body.userSettings;
        tasks.push(
          db.collection('user_settings').updateOne(
            { userId },
            { $set: { ...rest, userId } },
            { upsert: true },
          ),
        );
      }

      const exerciseOps = buildEntityBulkOps(
        userId,
        body.exercises,
        body.deletedIds?.exercises,
      );
      if (exerciseOps.length > 0) {
        tasks.push(db.collection('exercises').bulkWrite(exerciseOps, { ordered: false }));
      }

      const foodOps = buildEntityBulkOps(userId, body.foods, body.deletedIds?.foods);
      if (foodOps.length > 0) {
        tasks.push(db.collection('foods').bulkWrite(foodOps, { ordered: false }));
      }

      const mealOps = buildEntityBulkOps(userId, body.meals, body.deletedIds?.meals);
      if (mealOps.length > 0) {
        tasks.push(db.collection('meals').bulkWrite(mealOps, { ordered: false }));
      }

      const bodyStatOps = buildEntityBulkOps(
        userId,
        body.bodyStats,
        body.deletedIds?.bodyStats,
      );
      if (bodyStatOps.length > 0) {
        tasks.push(db.collection('body_stats').bulkWrite(bodyStatOps, { ordered: false }));
      }

      const workoutLogOps = buildDateLogBulkOps(userId, body.workoutLogs);
      if (workoutLogOps.length > 0) {
        tasks.push(db.collection('workout_logs').bulkWrite(workoutLogOps, { ordered: false }));
      }

      const mealLogOps = buildDateLogBulkOps(userId, body.mealLogs);
      if (mealLogOps.length > 0) {
        tasks.push(db.collection('meal_logs').bulkWrite(mealLogOps, { ordered: false }));
      }

      await Promise.all(tasks);
      return res.status(200).json({ serverTime: new Date().toISOString() });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Sync failed.';
    return res.status(500).json({ error: message });
  }
}
