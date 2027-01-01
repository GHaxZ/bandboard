// Backs up the database and uploaded files to BACKUP_DIR.
//
//   node scripts/backup.mjs            one full backup
//   node scripts/backup.mjs --boot     database only, before migrations run
//   node scripts/backup.mjs --watch    a full backup after a minute, then daily
//
// Each snapshot is a directory named after its time. Uploads never change once
// stored, so one copy of each is kept in BACKUP_DIR/uploads for as long as a
// snapshot lists it. With BACKUP_AGE_RECIPIENT, everything is encrypted before
// it is written. See README.md for restoring.
import Database from 'better-sqlite3';
import { spawn } from 'node:child_process';
import { constants, createReadStream, createWriteStream, existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rename, rm, stat, statfs, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { setTimeout as sleep } from 'node:timers/promises';

const env = process.env;
const database = env.DATABASE_PATH || '/app/data/sqlite.db';
const uploads = env.UPLOAD_DIR || '/app/uploads';
const root = env.BACKUP_DIR || '/app/backups';
const recipient = env.BACKUP_AGE_RECIPIENT || '';
const keep = Number(env.BACKUP_KEEP || 10);
const mirror = path.join(root, 'uploads');
const extension = recipient ? '.age' : '';

const DAY_MS = 24 * 60 * 60 * 1000;
const RESERVED_BYTES = 1024 ** 3;
const SNAPSHOT = /^20\d{6}-\d{6}(-\d+)?$/;
const UNFINISHED = /^\.tmp-/;

if (!Number.isInteger(keep) || keep < 0 || keep > 100) {
  console.error('BACKUP_KEEP must be an integer from 0 to 100');
  process.exit(1);
}

/** Write through a temporary name, so a file under its final name is complete. */
async function store(source, directory, name) {
  const temporary = path.join(directory, `.tmp-${name}`);
  try {
    if (recipient) {
      const age = spawn('age', ['-r', recipient, '-o', temporary], { stdio: ['pipe', 'ignore', 'inherit'] });
      const exited = new Promise((resolve, reject) => {
        age.on('error', reject);
        age.on('close', code => code === 0 ? resolve() : reject(new Error(`age exited with ${code}`)));
      });
      await Promise.all([pipeline(source, age.stdin), exited]);
    } else await pipeline(source, createWriteStream(temporary, { mode: 0o600 }));
    await rename(temporary, path.join(directory, name + extension));
  } catch (error) {
    await rm(temporary, { force: true });
    throw error;
  }
}

async function listUploads() {
  if (!existsSync(uploads)) return [];
  return (await readdir(uploads, { withFileTypes: true }))
    .filter(entry => entry.isFile() && !entry.name.endsWith('.tmp')).map(entry => entry.name);
}

async function listSnapshots() {
  return (await readdir(root, { withFileTypes: true }))
    .filter(entry => entry.isDirectory() && SNAPSHOT.test(entry.name)).map(entry => entry.name).sort().reverse();
}

async function snapshot() {
  const name = `${new Date().toISOString().replace(/\D/g, '').replace(/^(\d{8})(\d{6}).*/, '$1-$2')}-${process.pid}`;
  const staging = path.join(root, `.tmp-${name}`);
  await mkdir(staging, { recursive: true, mode: 0o700 });
  try {
    const connection = new Database(database, { readonly: true, fileMustExist: true });
    let bytes;
    // Serializing reads one consistent state, including the write-ahead log.
    try { bytes = connection.serialize(); } finally { connection.close(); }
    await store(Readable.from([bytes]), staging, 'sqlite.db');
    await writeFile(path.join(staging, 'uploads.json'), JSON.stringify(await listUploads()), { mode: 0o600 });
    await rename(staging, path.join(root, name));
  } catch (error) {
    await rm(staging, { recursive: true, force: true });
    throw error;
  }
  for (const old of (await listSnapshots()).slice(keep)) await rm(path.join(root, old), { recursive: true });
  return name;
}

async function copyUploads() {
  await mkdir(mirror, { recursive: true, mode: 0o700 });
  const current = await listUploads();
  const stored = new Set(await readdir(mirror));

  const wanted = new Set(current);
  for (const name of await listSnapshots()) {
    const listed = await readFile(path.join(root, name, 'uploads.json'), 'utf8').catch(() => '[]');
    for (const upload of JSON.parse(listed)) wanted.add(upload);
  }
  for (const name of stored) {
    if (!wanted.has(name.replace(/\.age$/, ''))) await rm(path.join(mirror, name), { force: true });
  }

  const missing = [];
  let bytes = 0;
  for (const name of current) {
    if (stored.has(name + extension)) continue;
    const info = await stat(path.join(uploads, name)).catch(() => null);
    if (info) { missing.push(name); bytes += info.size; }
  }
  const disk = await statfs(mirror);
  if (bytes && disk.bavail * disk.bsize < bytes + RESERVED_BYTES) {
    throw new Error(`Not enough space to back up ${missing.length} uploads (${Math.ceil(bytes / 1024 ** 2)} MB)`);
  }
  for (const name of missing) {
    const source = createReadStream(path.join(uploads, name), { flags: constants.O_RDONLY | constants.O_NOFOLLOW });
    await store(source, mirror, name).catch(error => { if (error.code !== 'ENOENT') throw error; });
  }
  // After turning encryption on or off, drop the copies of the other kind.
  for (const name of await readdir(mirror)) {
    const plain = name.replace(/\.age$/, '');
    if (name !== plain + extension && existsSync(path.join(mirror, plain + extension))) await rm(path.join(mirror, name));
  }
  return missing.length;
}

async function backup({ withUploads }) {
  if (keep === 0 || !existsSync(database)) return;
  await mkdir(root, { recursive: true, mode: 0o700 });
  for (const name of await readdir(root)) {
    if (UNFINISHED.test(name)) await rm(path.join(root, name), { recursive: true, force: true });
  }
  const name = await snapshot();
  const copied = withUploads && env.BACKUP_UPLOADS !== '0' ? await copyUploads() : 0;
  console.log(`Backup ${name} finished${copied ? `, ${copied} new uploads copied` : ''}.`);
}

const mode = process.argv[2];
if (mode === '--watch') {
  await sleep(60_000);
  for (;;) {
    try { await backup({ withUploads: true }); } catch (error) { console.error('Backup failed:', error); }
    await sleep(DAY_MS);
  }
} else await backup({ withUploads: mode !== '--boot' });
