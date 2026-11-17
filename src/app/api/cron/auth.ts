import crypto from 'crypto';

/**
 * Constant-time string comparison to prevent timing attacks on authorization tokens.
 */
function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    // Constant-time dummy comparison to prevent length timing leaks
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Verifies authorization for cron routes using timing-safe comparisons.
 * Supports:
 * - Authorization: Bearer <CRON_SECRET>
 * - x-cron-secret: <CRON_SECRET>
 */
export function verifyCronAuth(request: Request): boolean {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || cronSecret.trim() === '') {
    return false;
  }

  // 1. Check Authorization: Bearer <token>
  const authHeader = request.headers.get('authorization') || request.headers.get('Authorization');
  if (authHeader) {
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (match && match[1] && safeCompare(match[1].trim(), cronSecret)) {
      return true;
    }
  }

  // 2. Check x-cron-secret header
  const xCronSecret = request.headers.get('x-cron-secret') || request.headers.get('X-Cron-Secret');
  if (xCronSecret && safeCompare(xCronSecret.trim(), cronSecret)) {
    return true;
  }

  return false;
}
