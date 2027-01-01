import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { db } from '@/db';
import { rehearsals, rehearsalSongs, rehearsalVotes, resourceLeases, songs } from '@/db/schema';
import { getVotingState } from '@/app/actions/votes';
import { RESOURCE_LIMITS } from '@/lib/constants';
import { GET } from './route';

const session = vi.hoisted(() => ({ user: null as { id: string; username: string } | null }));
vi.mock('@/db', async () => {
  const { createTestDatabase } = await import('@/test/database');
  return createTestDatabase();
});
vi.mock('@/lib/auth', async (importOriginal) => ({
  ...await importOriginal<typeof import('@/lib/auth')>(),
  getSessionUser: async () => session.user,
  requireAuth: async () => session.user,
  getUserUuid: async () => 'member',
}));
vi.mock('@/app/actions/votes', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/app/actions/votes')>();
  return { ...actual, getVotingState: vi.fn(actual.getVotingState) };
});

const TICK = 2000;
let abort: AbortController;
let messages: string[];
let done: boolean;

async function open() {
  const response = await GET(new Request('http://localhost', { signal: abort.signal }), { params: Promise.resolve({ id: 'vote' }) });
  const reader = response.body!.getReader();
  void (async () => {
    for (;;) {
      const { value, done: end } = await reader.read();
      if (end) { done = true; return; }
      const text = new TextDecoder().decode(value);
      if (text.startsWith('data: ')) messages.push(text.slice(6));
    }
  })();
  await vi.advanceTimersByTimeAsync(0);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.mocked(getVotingState).mockClear();
  session.user = { id: 'member', username: 'Member' };
  abort = new AbortController(); messages = []; done = false;
  db.delete(resourceLeases).run(); db.delete(rehearsals).run(); db.delete(songs).run();
  db.insert(songs).values({ id: 'one', title: 'One', artist: 'Band', createdAt: 1 }).run();
  db.insert(rehearsals).values({ id: 'vote', title: 'Vote', type: 'vote', date: Date.now() + 9e6,
    votingEndsAt: Date.now() + 240_000, songSelectionCount: 1 }).run();
  db.insert(rehearsalSongs).values({ rehearsalId: 'vote', songId: 'one', sortOrder: 0 }).run();
});
afterEach(async () => { abort.abort(); await vi.advanceTimersByTimeAsync(TICK); vi.useRealTimers(); });

describe('voting stream', () => {
  it('loads the vote again only after something was written', async () => {
    await open();
    expect(messages).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(10 * TICK);
    expect(getVotingState).toHaveBeenCalledTimes(1);

    db.insert(rehearsalVotes).values({ id: 'v', rehearsalId: 'vote', songId: 'one', userUuid: 'other', createdAt: 1 }).run();
    await vi.advanceTimersByTimeAsync(TICK);
    expect(JSON.parse(messages[1]).candidates[0].voteCount).toBe(1);
  });
  it('keeps its connection slot for longer than one lease', async () => {
    await open();
    await vi.advanceTimersByTimeAsync(2 * RESOURCE_LIMITS.streamLeaseMs);
    expect(done).toBe(false);
    expect(db.select().from(resourceLeases).get()!.expiresAt).toBeGreaterThan(Date.now());
  });
  it('announces the result when the deadline passes without any write', async () => {
    await open();
    await vi.advanceTimersByTimeAsync(240_000 + TICK);
    expect(JSON.parse(messages.at(-1)!).finalizedAt).not.toBeNull();
    expect(done).toBe(true);
  });
  it('stops on the next tick once the session is revoked', async () => {
    await open();
    session.user = null;
    await vi.advanceTimersByTimeAsync(TICK);
    expect(done).toBe(true);
    expect(db.select().from(resourceLeases).all()).toEqual([]);
  });
});
