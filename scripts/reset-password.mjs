// Gives a member a temporary password and signs them out everywhere.
//
//   docker compose exec -u node bandboard node scripts/reset-password.mjs <username>
import { hash } from '@node-rs/argon2';
import Database from 'better-sqlite3';
import { createHash, randomBytes } from 'node:crypto';
import { statSync } from 'node:fs';

function fail(message) {
  console.error(message);
  process.exit(1);
}

const username = process.argv[2]?.trim();
if (!username) fail('Usage: node scripts/reset-password.mjs <username>');
const file = process.env.DATABASE_PATH ?? 'sqlite.db';
const owner = statSync(file, { throwIfNoEntry: false })?.uid;
if (owner === undefined) fail(`There is no database at ${file}.`);
// Files created by another user would lock the app out of its own database.
if (owner !== process.getuid()) fail('Run this as the user that owns the database. In Docker, add "-u node" after "exec".');

const connection = new Database(file, { fileMustExist: true });
connection.pragma('busy_timeout = 5000');
connection.pragma('foreign_keys = ON');
const user = connection.prepare('SELECT id, username FROM users WHERE lower(username) = lower(?)').get(username);
if (!user) fail(`There is no member called "${username}".`);

const password = randomBytes(15).toString('base64url');
// Keep in step with POLICY in src/lib/passwords.ts.
const passwordHash = await hash(password, {
  algorithm: 2, memoryCost: 65536, timeCost: 3, parallelism: 1, outputLen: 32, salt: randomBytes(16),
});
const account = createHash('sha256').update(user.username.toLowerCase()).digest('hex');
connection.transaction(() => {
  connection.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(passwordHash, user.id);
  connection.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id);
  connection.prepare('DELETE FROM rate_limits WHERE key = ?').run(`login:account:${account}`);
}).immediate();
connection.close();

console.log(`Temporary password for ${user.username}: ${password}`);
console.log('They should change it under Settings after signing in.');
