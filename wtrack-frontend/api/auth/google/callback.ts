import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  getRequestOrigin,
  OAUTH_STATE_COOKIE_NAME,
  parseCookies,
  setSessionCookie,
} from '../../_lib/auth.js';
import { getDb } from '../../_lib/mongo.js';
import { CURRENT_SYNC_SCHEMA } from '../../_lib/syncLegacy.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return res.redirect('/?authError=google_not_configured');
  }

  const code = typeof req.query.code === 'string' ? req.query.code : '';
  const state = typeof req.query.state === 'string' ? req.query.state : '';
  const cookies = parseCookies(req);
  const expectedState = cookies[OAUTH_STATE_COOKIE_NAME] ?? '';

  if (!code || !state || !expectedState || state !== expectedState) {
    return res.redirect('/?authError=google_state_invalid');
  }

  try {
    const redirectUri = `${getRequestOrigin(req)}/api/auth/google/callback`;
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }).toString(),
    });

    if (!tokenRes.ok) {
      return res.redirect('/?authError=google_token_failed');
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return res.redirect('/?authError=google_token_missing');
    }

    const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });

    if (!profileRes.ok) {
      return res.redirect('/?authError=google_userinfo_failed');
    }

    const profile = (await profileRes.json()) as {
      sub?: string;
      email?: string;
      name?: string;
      email_verified?: boolean;
    };

    const email = (profile.email ?? '').trim().toLowerCase();
    if (!email || !profile.sub) {
      return res.redirect('/?authError=google_email_missing');
    }

    const db = await getDb();
    const users = db.collection('users');
    const now = new Date().toISOString();
    const existing = await users.findOne({ email });

    let userId: string;
    let displayName: string;
    const intent = state.endsWith('.register') ? 'register' : 'login';

    if (existing) {
      if (intent === 'register') {
        return res.redirect('/?authError=google_already_registered');
      }
      userId = String(existing.userId);
      displayName = String(existing.name || profile.name || email.split('@')[0]);
      await users.updateOne(
        { email },
        { $set: { googleId: profile.sub, updatedAt: now } },
      );
    } else {
      if (intent === 'login') {
        return res.redirect('/?authError=google_not_registered');
      }
      userId = crypto.randomUUID();
      displayName = (profile.name ?? '').trim() || email.split('@')[0];
      await users.insertOne({
        _id: userId as unknown as never,
        userId,
        email,
        name: displayName,
        googleId: profile.sub,
        provider: 'google',
        syncSchemaVersion: CURRENT_SYNC_SCHEMA,
        createdAt: now,
        updatedAt: now,
      });

      await db.collection('user_settings').updateOne(
        { userId },
        {
          $setOnInsert: {
            userId,
            profile: {
              id: 'active',
              name: displayName,
              dateOfBirth: null,
              gender: null,
              age: null,
              heightCm: null,
              mobileNumber: '',
              email,
              updatedAt: now,
            },
            updatedAt: now,
            syncedAt: now,
          },
        },
        { upsert: true },
      );
    }

    setSessionCookie(req, res, { userId, email, name: displayName });
    return res.redirect('/?authSuccess=google');
  } catch (err) {
    console.error('[auth:google-callback]', err);
    return res.redirect('/?authError=google_server_error');
  }
}
