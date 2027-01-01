import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { db } from '@/db';
import { songs, customTracks, rateLimits } from '@/db/schema';
import { POST } from './route';

const uploadLocation = vi.hoisted(() => ({ directory: '' }));
vi.mock('@/db', async () => {
  const { createTestDatabase } = await import('@/test/database');
  return createTestDatabase();
});
vi.mock('@/lib/auth', async (importOriginal) => ({
  ...await importOriginal<typeof import('@/lib/auth')>(),
  requireAuth: async () => ({ id: 'member', username: 'member' }),
}));
vi.mock('@/lib/uploads', async (importOriginal) => ({
  ...await importOriginal<typeof import('@/lib/uploads')>(),
  ensureUploadDir: () => {},
  storedPath: (name: string) => path.join(uploadLocation.directory, name),
}));

beforeAll(async () => {
  uploadLocation.directory = await mkdtemp(path.join(tmpdir(), 'bandboard-upload-test-'));
  db.insert(songs).values({ id: 'original', title: 'Original', artist: 'Band', songType: 'original', createdAt: Date.now() }).run();
});
afterAll(async () => { await rm(uploadLocation.directory, { recursive: true, force: true }); });

function wav() {
  const buf = Buffer.alloc(44); buf.write('RIFF'); buf.writeUInt32LE(36, 4); buf.write('WAVE', 8);
  return buf;
}
function uploadRequest(startOffset: string, duration: string) {
  const form = new FormData();
  form.set('songId', 'original');
  form.set('role', 'Guitar');
  form.set('kind', 'stem');
  form.set('startOffset', startOffset);
  form.set('duration', duration);
  form.set('file', new File([wav()], 'take.wav', { type: 'audio/wav' }));
  return new Request('http://localhost/api/uploads', { method: 'POST', headers: { origin: 'http://localhost' }, body: form });
}

describe('stem upload', () => {
  it('persists alignment and duration staged before the first save', async () => {
    const response = await POST(uploadRequest('-1.25', '120.5'));
    expect(response.status).toBe(200);
    const { track } = await response.json();
    expect(track.startOffset).toBe(-1.25);
    expect(track.duration).toBe(120.5);
    const row = db.select().from(customTracks).get();
    expect(row?.startOffset).toBe(-1.25);
    expect(row?.duration).toBe(120.5);
    expect(await readFile(path.join(uploadLocation.directory, track.storedName))).toEqual(wav());
  });

  it.each([['NaN', '10'], ['0', '-1'], ['Infinity', '10']])('rejects invalid timing %s / %s before saving a file', async (offset, duration) => {
    const before = db.select().from(customTracks).all().length;
    expect((await POST(uploadRequest(offset, duration))).status).toBe(400);
    expect(db.select().from(customTracks).all()).toHaveLength(before);
  });
});

function mediaRequest(kind: string, file: File) {
  const form = new FormData();
  form.set('songId', 'original');
  form.set('role', 'Guitar');
  form.set('kind', kind);
  form.set('file', file);
  return new Request('http://localhost/api/uploads', { method: 'POST', headers: { origin: 'http://localhost' }, body: form });
}
function mp4() {
  const buf = Buffer.alloc(64); buf.writeUInt32BE(24, 0); buf.write('ftypisom', 4); buf.write('isomiso2', 16);
  return new File([buf], 'lesson.mp4', { type: 'video/mp4' });
}

describe('upload allowance', () => {
  it('charges a rejected upload only for what was sent', async () => {
    const used = () => db.select().from(rateLimits).all().find((row) => row.key === 'upload-bytes:member')?.count ?? 0;
    const before = used();
    const response = await POST(mediaRequest('stem', new File(['not audio'], 'notes.txt', { type: 'text/plain' })));
    expect(response.status).toBe(400);
    const extra = mediaRequest('stem', new File([wav()], 'take.wav', { type: 'audio/wav' }));
    const form = await extra.formData();
    form.append('songId', 'again');
    expect((await POST(new Request(extra.url, { method: 'POST', headers: { origin: 'http://localhost' }, body: form }))).status).toBe(400);
    expect(used() - before).toBeLessThan(10_000);
  });
});

describe('cover media upload', () => {
  // The media dialog sends its slot name as the kind.
  it.each(['backing', 'tab'])('accepts audio and video for the %s slot', async (kind) => {
    const audio = await POST(mediaRequest(kind, new File([wav()], 'take.wav', { type: 'audio/wav' })));
    expect(audio.status).toBe(200);
    expect((await audio.json()).track).toMatchObject({ songId: 'original', role: 'Guitar', isVideo: false });
    const video = await POST(mediaRequest(kind, mp4()));
    expect(video.status).toBe(200);
    expect((await video.json()).track).toMatchObject({ isVideo: true });
  });

  it('rejects unknown kinds and video stems before saving a file', async () => {
    const before = db.select().from(customTracks).all().length;
    expect((await POST(mediaRequest('artifact', new File([wav()], 'take.wav', { type: 'audio/wav' })))).status).toBe(400);
    expect((await POST(mediaRequest('stem', mp4()))).status).toBe(400);
    expect(db.select().from(customTracks).all()).toHaveLength(before);
  });
});
