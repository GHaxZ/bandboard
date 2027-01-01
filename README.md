# Bandboard

A private web app for a band: a shared song library with backing tracks and tabs,
rehearsals with setlists, votes on what to play next, and practice modes that keep
each member's notes, markers and progress.

Members sign in with their own account. Everyone who can sign in can see and edit
the library, rehearsals and votes. Notes, progress and settings belong to one member.

## Run it with Docker

```sh
cp .env.example .env     # then edit it, see below
docker compose up -d --build
```

Open the address you set as `APP_ORIGIN` and create an account with the invite code.
To update, pull the new code and run the same `docker compose` command again. The
database is backed up before it is migrated.

### Settings

`.env.example` describes every setting. These matter most:

| Setting | Use |
| --- | --- |
| `APP_ORIGIN` | The address members open, such as `https://band.example.com`. Set it on every server. |
| `BAND_SECRET` | The invite code for new accounts. Use `openssl rand -hex 16`. |
| `REGISTRATION_MODE` | `invite` (default), `closed` once everyone has an account, or `open`. |
| `BIND_ADDRESS` | `127.0.0.1` if your reverse proxy or tunnel runs on the same machine, so nobody can go around it. |
| `TRUST_PROXY` | `true` only if the app can be reached solely through a proxy that overwrites `X-Real-IP`. |

### HTTPS

Bandboard expects HTTPS, from a reverse proxy or tunnel in front of it. The proxy must
pass on the `Host` header, allow request bodies of 251 MB for uploads, and not buffer
`/api/rehearsals/*/voting-stream`, which keeps votes live.

On a trusted home network without HTTPS, set `APP_ORIGIN` to the exact `http://`
address that members open, such as `http://192.168.1.20:3000`. Without that, browsers
refuse to load the page's scripts and nobody can sign in. Passwords then cross the
network unencrypted.

## Backups

A backup is taken before every start and once a day. Each one is a folder in the
`bandboard_backups` volume with a copy of the database. Uploaded files are copied once
to `uploads` in the same volume, and removed when no kept backup lists them.

- `BACKUP_KEEP` sets how many backups to keep (default 10, `0` turns them off).
- `BACKUP_UPLOADS=0` leaves out uploaded files. Copying them needs as much free space
  as the uploads take up.
- `BACKUP_AGE_RECIPIENT` encrypts everything with [age](https://age-encryption.org).
  Create a key with `age-keygen -o key.txt`, set the public key here, and keep
  `key.txt` somewhere other than this server.

The volume is on the same disk as the app, so copy it to another machine regularly:

```sh
docker compose cp bandboard:/app/backups ./bandboard-backups
```

To back up right now, run `docker compose exec bandboard node scripts/backup.mjs`.

### Restore

This replaces the current data with a backup.

```sh
docker compose stop
docker compose run --rm --entrypoint sh bandboard
```

In the shell that opens, pick a folder from the list and use its name for `SNAPSHOT`:

```sh
ls backups
mkdir data/replaced && mv data/sqlite.db* data/replaced/
cp backups/SNAPSHOT/sqlite.db data/sqlite.db
cp -n backups/uploads/* uploads/
exit
```

For an encrypted backup, add `-v "$PWD/key.txt:/key.txt:ro"` after `--rm`, and use
these in place of the two `cp` commands:

```sh
age -d -i /key.txt -o data/sqlite.db backups/SNAPSHOT/sqlite.db.age
for f in backups/uploads/*.age; do age -d -i /key.txt -o "uploads/$(basename "$f" .age)" "$f"; done
```

Then start the app with `docker compose up -d`. Delete `data/replaced` once everything
looks right.

## Reset a password

```sh
docker compose exec -u node bandboard node scripts/reset-password.mjs USERNAME
```

This prints a temporary password and signs the member out everywhere.

## Development

You need Node.js 22.

```sh
npm ci
cp .env.example .env     # set REGISTRATION_MODE=open to create an account
npm run dev
```

The app opens at http://localhost:3000 and keeps its data in `sqlite.db` and `uploads/`
in this folder.

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

After changing `src/db/schema.ts`, run `npm run db:generate` and commit the new file in
`drizzle/`. The app applies migrations when it starts.

| Folder | Contents |
| --- | --- |
| `src/app` | Pages, server actions (`actions/`) and upload, cover and voting routes (`api/`) |
| `src/components` | Interface components, with basic ones in `ui/` |
| `src/hooks` | Playback engines and other React hooks |
| `src/stores` | Shared client state: the player and unsaved changes |
| `src/lib` | Server and shared logic: sign-in, limits, uploads, lookups |
| `src/db`, `drizzle` | Database schema and migrations |
| `scripts` | Backup, password reset and build helpers |

### Keyboard shortcuts in practice mode

Space plays and pauses, the left and right arrows skip five seconds, `0` returns to the
start, `1` to `9` jump to markers, and `T` switches between the backing track and the
tab video. When practising a setlist, `T` turns auto-advance on or off.
