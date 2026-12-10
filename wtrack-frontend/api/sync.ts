import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSessionUser } from './_lib/auth.js';
import { sendServerError } from './_lib/http.js';
import { getDb } from './_lib/mongo.js';
import { migrateLegacySyncData } from './_lib/syncLegacy.js';
import { applyDeletions, readChanges, upsertRecords, writeSettings } from './_lib/syncStore.js';
import {
  isIsoTimestamp,
  parsePushBody,
  SYNC_TABLES,
  SyncValidationError,
  type SyncPushBody,
} from './_lib/syncValidation.js';

/**
 * The download cursor is set this far back from the time the download started, so a write that
 * was still in progress during the download is picked up by the next one. Records downloaded
 * twice are harmless: the client keeps whichever copy is newer.
 */
const CURSOR_OVERLAP_MS = 60_000;

/**
 * GET  /api/sync?since=<cursor>  → { cursor, settings, records } changed since the cursor
 * POST /api/sync                 → stores { settings, records, deletions } from the device
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  const user = getSessionUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let since: string | null = null;
  let body: SyncPushBody | null = null;
  if (req.method === 'GET') {
    const raw = typeof req.query.since === 'string' ? req.query.since : '';
    if (raw && !isIsoTimestamp(raw)) {
      return res.status(400).json({ error: 'since must be a timestamp.' });
    }
    since = raw || null;
  } else {
    try {
      body = parsePushBody(req.body);
    } catch (err) {
      if (err instanceof SyncValidationError) {
        return res.status(400).json({ error: err.message });
      }
      return sendServerError(res, err, 'sync:parse');
    }
  }

  try {
    const db = await getDb();
    const { userId } = user;
    await migrateLegacySyncData(db, userId);

    if (body) {
      const syncedAt = new Date().toISOString();
      await Promise.all([
        writeSettings(db, userId, body.settings, syncedAt),
        ...SYNC_TABLES.map(async (table) => {
          await upsertRecords(db, table, userId, body.records[table] ?? [], syncedAt);
          await applyDeletions(
            db,
            table,
            userId,
            body.deletions.filter((deletion) => deletion.table === table),
            syncedAt,
          );
        }),
      ]);
      return res.status(200).json({ ok: true });
    }

    const cursor = new Date(Date.now() - CURSOR_OVERLAP_MS).toISOString();
    const changes = await readChanges(db, userId, since);

    // Accounts created before profiles were synced: build the profile from the account itself
    if (!since && !changes.settings?.profile) {
      const account = await db.collection('users').findOne(
        { userId },
        { projection: { name: 1, email: 1, dateOfBirth: 1, gender: 1, createdAt: 1 } },
      );
      if (account) {
        const dateOfBirth = typeof account.dateOfBirth === 'string' ? account.dateOfBirth : null;
        changes.settings = {
          ...(changes.settings ?? {}),
          profile: {
            id: 'active',
            name: String(account.name ?? ''),
            dateOfBirth,
            gender: typeof account.gender === 'string' ? account.gender : null,
            age: ageFromDateOfBirth(dateOfBirth),
            heightCm: null,
            mobileNumber: '',
            email: String(account.email ?? ''),
            // Older than any edit, so a profile edited on a device always wins
            updatedAt:
              typeof account.createdAt === 'string' ? account.createdAt : new Date(0).toISOString(),
          },
        };
      }
    }

    return res.status(200).json({ cursor, ...changes });
  } catch (err) {
    return sendServerError(res, err, `sync:${req.method}`);
  }
}

function ageFromDateOfBirth(dateOfBirth: string | null): number | null {
  if (!dateOfBirth) return null;
  const dob = new Date(dateOfBirth);
  if (Number.isNaN(dob.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) age -= 1;
  return age >= 10 && age <= 120 ? age : null;
}
