import type { VercelRequest, VercelResponse } from '@vercel/node';

/**
 * Logs the real error (visible in the Vercel function logs) and sends the client a generic
 * message, so database errors and other internals never reach the browser.
 */
export function sendServerError(res: VercelResponse, err: unknown, context: string) {
  console.error(`[${context}]`, err);
  return res.status(500).json({ error: 'Something went wrong. Please try again.' });
}

/** The caller's IP. On Vercel, `x-forwarded-for` is set by the platform and cannot be spoofed. */
export function getClientIp(req: VercelRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  const first = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0]?.trim();
  if (first) return first;
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp) return realIp;
  return req.socket?.remoteAddress ?? 'unknown';
}
