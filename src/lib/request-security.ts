/** Custom POST routes must receive a same-origin browser request. Server Actions
 * additionally have Next's built-in Origin/Host validation. Never trust Host as
 * the canonical origin when an explicit APP_ORIGIN is configured. Without one,
 * compare hosts like Next does: request.url holds the bind address (0.0.0.0) in
 * the standalone server, and a page on another site cannot forge Host.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin || request.headers.get('sec-fetch-site') === 'cross-site') return false;
  try {
    const parsed = new URL(origin);
    if (parsed.origin !== origin) return false;
    if (process.env.APP_ORIGIN) return origin === new URL(process.env.APP_ORIGIN).origin;
    const host = request.headers.get('host');
    return host ? parsed.host === host.toLowerCase() : origin === new URL(request.url).origin;
  } catch { return false; }
}
