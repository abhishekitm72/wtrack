import type { VercelResponse } from '@vercel/node';
import type { Db } from 'mongodb';

export interface RateLimitRule {
  /** What is being counted, e.g. `login:email:someone@example.com`. */
  key: string;
  limit: number;
  windowMs: number;
}

interface RateLimitDoc {
  _id: string;
  count: number;
  expiresAt: Date;
}

/**
 * Counts one attempt against each rule, in fixed time windows stored in MongoDB so the limit
 * holds across serverless instances. Old windows are removed by a TTL index on `expiresAt`.
 * Returns how many seconds the caller must wait, or 0 when every rule is within its limit.
 */
export async function consumeRateLimit(db: Db, rules: RateLimitRule[]): Promise<number> {
  const now = Date.now();
  const waits = await Promise.all(
    rules.map(async (rule) => {
      const windowStart = Math.floor(now / rule.windowMs) * rule.windowMs;
      const expiresAt = new Date(windowStart + rule.windowMs);
      const doc = await db.collection<RateLimitDoc>('rate_limits').findOneAndUpdate(
        { _id: `${rule.key}:${windowStart}` },
        { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
        { upsert: true, returnDocument: 'after' },
      );
      const count = doc?.count ?? 1;
      return count > rule.limit ? Math.ceil((expiresAt.getTime() - now) / 1000) : 0;
    }),
  );
  return Math.max(0, ...waits);
}

export function sendTooManyAttempts(res: VercelResponse, retryAfterSeconds: number) {
  const minutes = Math.max(1, Math.ceil(retryAfterSeconds / 60));
  res.setHeader('Retry-After', String(retryAfterSeconds));
  return res.status(429).json({
    error: `Too many attempts. Please try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`,
  });
}

const MINUTE_MS = 60 * 1000;

export const LOGIN_LIMITS = {
  perIp: { limit: 30, windowMs: 15 * MINUTE_MS },
  perEmail: { limit: 10, windowMs: 15 * MINUTE_MS },
};

export const REGISTER_LIMITS = {
  perIp: { limit: 10, windowMs: 60 * MINUTE_MS },
};
