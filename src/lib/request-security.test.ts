import { afterEach, describe, expect, it, vi } from 'vitest';
import { isSameOrigin } from './request-security';
afterEach(() => vi.unstubAllEnvs());
describe('custom route origin checks', () => {
  it('requires an exact browser origin, including scheme and port', () => {
    for (const origin of [undefined, 'null', 'https://evil.example', 'http://band.example', 'https://band.example:444']) {
      const headers = origin ? { origin } : undefined;
      expect(isSameOrigin(new Request('https://band.example/api/uploads', { headers }))).toBe(false);
    }
    expect(isSameOrigin(new Request('https://band.example/api/uploads', { headers: { origin: 'https://band.example' } }))).toBe(true);
  });
  it('uses configured external origin behind a reverse proxy', () => {
    vi.stubEnv('APP_ORIGIN', 'https://band.example');
    expect(isSameOrigin(new Request('http://localhost:3000/api/uploads', { headers: { origin: 'https://band.example' } }))).toBe(true);
    expect(isSameOrigin(new Request('http://localhost:3000/api/uploads', { headers: { origin: 'http://localhost:3000' } }))).toBe(false);
  });
  it('compares against Host when APP_ORIGIN is unset, because the standalone server reports its bind address', () => {
    const check = (origin: string, host: string) =>
      isSameOrigin(new Request('http://0.0.0.0:3000/api/uploads', { headers: { origin, host } }));
    expect(check('http://192.168.1.20:3000', '192.168.1.20:3000')).toBe(true);
    expect(check('https://band.example', 'band.example')).toBe(true);
    expect(check('https://evil.example', 'band.example')).toBe(false);
    expect(check('http://192.168.1.20:4000', '192.168.1.20:3000')).toBe(false);
  });
  it('rejects requests that the browser marks as cross-site', () => {
    expect(isSameOrigin(new Request('https://band.example/api/uploads',
      { headers: { origin: 'https://band.example', 'sec-fetch-site': 'cross-site' } }))).toBe(false);
  });
});
