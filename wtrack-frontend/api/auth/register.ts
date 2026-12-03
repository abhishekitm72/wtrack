import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { hashPassword, setSessionCookie } from '../_lib/auth.js';
import { getDb } from '../_lib/mongo.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = (req.body ?? {}) as {
      name?: string;
      email?: string;
      password?: string;
      dateOfBirth?: string;
      gender?: string;
    };
    const name = (body.name ?? '').trim();
    const email = (body.email ?? '').trim().toLowerCase();
    const password = body.password ?? '';
    const dateOfBirth = (body.dateOfBirth ?? '').trim();
    const gender = (body.gender ?? '').trim();

    if (!name) {
      return res.status(400).json({ error: 'Name is required.' });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Enter a valid email address.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }

    const db = await getDb();
    const users = db.collection('users');
    const existing = await users.findOne({ email });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const userId = crypto.randomUUID();
    const now = new Date().toISOString();
    const displayName = name || email.split('@')[0];

    await users.insertOne({
      _id: userId as unknown as never,
      userId,
      email,
      name: displayName,
      dateOfBirth: dateOfBirth || null,
      gender: gender || null,
      passwordHash: hashPassword(password),
      provider: 'credentials',
      createdAt: now,
      updatedAt: now,
    });

    let computedAge: number | null = null;
    if (dateOfBirth) {
      const dob = new Date(dateOfBirth);
      if (!Number.isNaN(dob.getTime())) {
        const today = new Date();
        let age = today.getFullYear() - dob.getFullYear();
        const m = today.getMonth() - dob.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
          age -= 1;
        }
        if (age >= 10 && age <= 120) {
          computedAge = age;
        }
      }
    }

    await db.collection('user_settings').updateOne(
      { userId },
      {
        $setOnInsert: {
          userId,
          profile: {
            id: 'active',
            name: displayName,
            dateOfBirth: dateOfBirth || null,
            gender: gender || null,
            age: computedAge,
            heightCm: null,
            mobileNumber: '',
            email,
            updatedAt: now,
          },
          updatedAt: now,
        },
      },
      { upsert: true },
    );

    const user = { userId, email, name: displayName };
    setSessionCookie(req, res, user);
    return res.status(201).json({ user });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to register.';
    return res.status(500).json({ error: message });
  }
}
