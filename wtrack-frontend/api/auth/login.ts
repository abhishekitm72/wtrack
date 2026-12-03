import type { VercelRequest, VercelResponse } from '@vercel/node';
import { setSessionCookie, verifyPassword } from '../_lib/auth.js';
import { getDb } from '../_lib/mongo.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = (req.body ?? {}) as { email?: string; password?: string };
    const email = (body.email ?? '').trim().toLowerCase();
    const password = body.password ?? '';

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const db = await getDb();
    const record = await db.collection('users').findOne({ email });
    if (!record || typeof record.passwordHash !== 'string') {
      return res.status(401).json({
        error: record
          ? 'This account uses Google Sign-In. Please continue with Google.'
          : 'Invalid email or password.',
      });
    }

    if (!verifyPassword(password, record.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = {
      userId: String(record.userId),
      email: String(record.email),
      name: String(record.name ?? ''),
    };
    setSessionCookie(req, res, user);
    return res.status(200).json({ user });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to sign in.';
    return res.status(500).json({ error: message });
  }
}
