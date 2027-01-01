/** An explicit http:// APP_ORIGIN opts a trusted local network out of HTTPS. */
export function requiresHttps(): boolean {
  return process.env.NODE_ENV === 'production' && !process.env.APP_ORIGIN?.startsWith('http://');
}
export function contentSecurityPolicy(nonce: string, production: boolean, https = production): string {
  return [
    "default-src 'self'",
    `script-src 'self' ${production ? `'nonce-${nonce}' 'strict-dynamic'` : "'unsafe-inline' 'unsafe-eval'"} https://www.youtube.com https://s.ytimg.com`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self'",
    // blob: reads files that are chosen but not uploaded yet, for their waveform.
    `connect-src 'self' blob: https://www.youtube.com https://www.youtube-nocookie.com${production ? '' : ' ws: wss:'}`,
    "media-src 'self' blob:",
    "frame-src https://www.youtube.com https://www.youtube-nocookie.com",
    "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
    ...(https ? ['upgrade-insecure-requests'] : []),
  ].join('; ');
}
