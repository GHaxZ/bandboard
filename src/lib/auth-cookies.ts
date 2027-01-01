import { requiresHttps } from './security-headers';

/** Require HTTPS in production unless APP_ORIGIN is explicitly http://. */
export function authCookieOptions() {
  return {
    httpOnly: true,
    secure: requiresHttps(),
    sameSite: 'lax' as const,
    path: '/',
  };
}
