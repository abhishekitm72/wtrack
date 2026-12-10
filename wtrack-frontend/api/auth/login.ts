import type { VercelRequest, VercelResponse } from '@vercel/node';
import { setSessionCookie, verifyPassword } from '../_lib/auth.js';
import { getClientIp, sendServerError } from '../_lib/http.js';
import { getDb } from '../_lib/mongo.js';
import { consumeRateLimit, LOGIN_LIMITS, sendTooManyAttempts } from '../_lib/rateLimit.js';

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
    const retryAfter = await consumeRateLimit(db, [
      { key: `login:ip:${getClientIp(req)}`, ...LOGIN_LIMITS.perIp },
      { key: `login:email:${email}`, ...LOGIN_LIMITS.perEmail },
    ]);
    if (retryAfter > 0) {
      return sendTooManyAttempts(res, retryAfter);
    }

    const record = await db.collection('users').findOne({ email });
    if (!record || typeof record.passwordHash !== 'string') {
      return res.status(401).json({
        error: record
          ? 'This account uses Google Sign-In. Please continue with Google.'
          : 'Invalid email or password.',
      });
    }

    if (!(await verifyPassword(password, record.passwordHash))) {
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
    return sendServerError(res, err, 'auth:login');
  }
}
