import type { VercelRequest, VercelResponse } from '@vercel/node';
import { setSessionCookie, type SessionUser } from '../api/_lib/auth.js';
import { getDb } from '../api/_lib/mongo.js';
import { CURRENT_SYNC_SCHEMA } from '../api/_lib/syncLegacy.js';

/*
 * Local development only. The Vite dev server (wtrackDevApiPlugin in vite.config.ts) calls this
 * before the real /api/auth/login handler. It lives outside api/, so Vercel never deploys it and
 * production sign-in is untouched.
 *
 * When the posted credentials match VITE_DEV_LOGIN_USERNAME / VITE_DEV_LOGIN_PASSWORD from
 * .env.development, it signs in a fixed development account. That account has no password stored,
 * so the real login endpoint can never sign into it.
 */

function devLoginCredentials(): { username: string; password: string } | null {
  const username = process.env.VITE_DEV_LOGIN_USERNAME?.trim().toLowerCase();
  const password = process.env.VITE_DEV_LOGIN_PASSWORD;
  return username && password ? { username, password } : null;
}

function isMongoConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI || process.env.STORAGE_URL || process.env.MONGODB_URL);
}

/** Answers the request and returns true for the development credentials; otherwise returns false. */
export default async function devLogin(req: VercelRequest, res: VercelResponse): Promise<boolean> {
  const credentials = devLoginCredentials();
  const body = (req.body ?? {}) as { email?: unknown; password?: unknown };
  if (
    !credentials ||
    typeof body.email !== 'string' ||
    body.email.trim().toLowerCase() !== credentials.username ||
    body.password !== credentials.password
  ) {
    return false;
  }

  const user: SessionUser = {
    userId: `dev-${credentials.username}`,
    email: credentials.username,
    name: credentials.username,
  };

  // With a database configured, the account gets a user record so cloud sync works for it.
  // Without one, sign-in still succeeds and the app runs on local data only.
  if (isMongoConfigured()) {
    try {
      const db = await getDb();
      const now = new Date().toISOString();
      await db.collection('users').updateOne(
        { userId: user.userId },
        {
          $setOnInsert: {
            _id: user.userId as unknown as never,
            ...user,
            provider: 'dev',
            syncSchemaVersion: CURRENT_SYNC_SCHEMA,
            createdAt: now,
            updatedAt: now,
          },
        },
        { upsert: true },
      );
    } catch (err) {
      console.warn('[wtrack-dev-login] Could not save the development account; signing in anyway.', err);
    }
  }

  setSessionCookie(req, res, user);
  res.status(200).json({ user });
  return true;
}
