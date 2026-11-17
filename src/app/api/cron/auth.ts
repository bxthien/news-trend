/**
 * Verifies authorization for cron routes.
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
    if (match && match[1] && match[1].trim() === cronSecret) {
      return true;
    }
  }

  // 2. Check x-cron-secret header
  const xCronSecret = request.headers.get('x-cron-secret') || request.headers.get('X-Cron-Secret');
  if (xCronSecret && xCronSecret.trim() === cronSecret) {
    return true;
  }

  return false;
}
