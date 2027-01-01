import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { chmod, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { hashPassword, needsPasswordRehash, verifyPassword } from '@/lib/passwords';

const exec = promisify(execFile);
let directory: string;
let live: Database.Database;
const at = (...parts: string[]) => path.join(directory, ...parts);
const run = (script: string, args: string[] = [], env: Record<string, string> = {}) =>
  exec(process.execPath, [`scripts/${script}`, ...args], { env: { ...process.env, DATABASE_PATH: at('data/sqlite.db'),
    UPLOAD_DIR: at('uploads'), BACKUP_DIR: at('backups'), BACKUP_KEEP: '2', BACKUP_AGE_RECIPIENT: '', ...env } });
const snapshots = async () => (await readdir(at('backups'))).filter(name => /^20/.test(name)).sort();

beforeEach(async () => {
  directory = await mkdtemp(path.join(tmpdir(), 'bandboard-scripts-'));
  await mkdir(at('data')); await mkdir(at('uploads')); await mkdir(at('backups'));
  live = new Database(at('data/sqlite.db'));
  live.pragma('journal_mode = WAL');
  migrate(drizzle(live), { migrationsFolder: './drizzle' });
});
afterEach(async () => { live.close(); await rm(directory, { recursive: true, force: true }); });

describe('backup script', () => {
  const addSong = (title: string) =>
    live.prepare("INSERT INTO songs (id, title, artist, created_at) VALUES (?, ?, 'Band', 1)").run(title, title);

  it('captures the running database, including writes still in its log', async () => {
    addSong('Latest');
    await run('backup.mjs');
    const copy = new Database(at('backups', (await snapshots())[0], 'sqlite.db'), { readonly: true });
    expect(copy.prepare('SELECT title FROM songs').all()).toEqual([{ title: 'Latest' }]);
    expect(copy.pragma('integrity_check', { simple: true })).toBe('ok');
    copy.close();
  });

  it('keeps an upload until no retained snapshot lists it, and never follows links', async () => {
    await writeFile(at('uploads/a.mp3'), 'first');
    await writeFile(at('uploads/upload-1.tmp'), 'partial');
    await symlink('/etc/hostname', at('uploads/link.mp3'));
    await run('backup.mjs');
    expect(await readdir(at('backups/uploads'))).toEqual(['a.mp3']);
    await rm(at('uploads/a.mp3'));
    await writeFile(at('uploads/b.mp3'), 'second');
    await run('backup.mjs');
    expect(await readdir(at('backups/uploads'))).toEqual(['a.mp3', 'b.mp3']);
    await run('backup.mjs');
    await run('backup.mjs');
    expect(await readdir(at('backups/uploads'))).toEqual(['b.mp3']);
    expect(await readFile(at('backups/uploads/b.mp3'), 'utf8')).toBe('second');
  });

  it('removes only its own old snapshots and unfinished files', async () => {
    for (const name of ['20250101-000000-1', '20250102-000000', '.tmp-20250103-000000-1', 'my-copy']) await mkdir(at('backups', name));
    await run('backup.mjs', ['--boot']);
    const left = await readdir(at('backups'));
    expect(left).toHaveLength(3);
    expect(left).toEqual(expect.arrayContaining(['20250102-000000', 'my-copy']));
  });

  it('writes nothing readable when a recipient is set, and nothing at all when encryption fails', async () => {
    await mkdir(at('bin'));
    // Stands in for age: age -r <recipient> -o <file>
    await writeFile(at('bin/age'), '#!/bin/sh\n[ "$2" = good ] || exit 1\n{ echo sealed; tr "a-zA-Z" "n-za-mN-ZA-M"; } > "$4"\n');
    await chmod(at('bin/age'), 0o755);
    const PATH = `${at('bin')}:${process.env.PATH}`;
    await writeFile(at('uploads/a.mp3'), 'first');
    await run('backup.mjs');
    expect(await readdir(at('backups/uploads'))).toEqual(['a.mp3']);
    await run('backup.mjs', [], { PATH, BACKUP_AGE_RECIPIENT: 'good' });
    const name = (await snapshots()).at(-1)!;
    expect((await readdir(at('backups', name))).sort()).toEqual(['sqlite.db.age', 'uploads.json']);
    expect(await readdir(at('backups/uploads'))).toEqual(['a.mp3.age']);
    expect(await readFile(at('backups/uploads/a.mp3.age'), 'utf8')).toBe('sealed\nsvefg');
    const before = await snapshots();
    await expect(run('backup.mjs', [], { PATH, BACKUP_AGE_RECIPIENT: 'bad' })).rejects.toThrow();
    expect(await snapshots()).toEqual(before);
    expect((await readdir(at('backups'))).filter(entry => entry.startsWith('.'))).toEqual([]);
  });

  it('can be turned off', async () => {
    await run('backup.mjs', [], { BACKUP_KEEP: '0' });
    expect(await readdir(at('backups'))).toEqual([]);
    await run('backup.mjs', [], { BACKUP_UPLOADS: '0' });
    expect(existsSync(at('backups/uploads'))).toBe(false);
  });
});

describe('password reset script', () => {
  it('sets a working temporary password and signs out only that member', async () => {
    const old = await hashPassword('the old password');
    const addUser = live.prepare('INSERT INTO users VALUES (?, ?, ?, 1)');
    addUser.run('a', 'Alice', old); addUser.run('b', 'Bob', old);
    live.exec("INSERT INTO sessions VALUES ('one', 'a', 1, 1), ('two', 'b', 1, 1)");
    const { stdout } = await run('reset-password.mjs', ['alice']);
    const password = /Temporary password for Alice: (\S+)/.exec(stdout)![1];
    const stored = live.prepare('SELECT password_hash AS hash FROM users ORDER BY id').all() as { hash: string }[];
    expect(await verifyPassword(password, stored[0].hash)).toBe(true);
    expect(needsPasswordRehash(stored[0].hash)).toBe(false);
    expect(stored[1].hash).toBe(old);
    expect(live.prepare('SELECT token FROM sessions').all()).toEqual([{ token: 'two' }]);
  });

  it('explains unknown members and missing databases', async () => {
    await expect(run('reset-password.mjs', ['nobody'])).rejects.toThrow('no member called');
    await expect(run('reset-password.mjs', ['alice'], { DATABASE_PATH: at('missing.db') })).rejects.toThrow('no database');
    expect(existsSync(at('missing.db'))).toBe(false);
  });
});
