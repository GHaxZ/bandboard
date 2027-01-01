import { db } from '@/db';

/** A value that changes whenever the database is written, by this process
 *  (total_changes) or another one (data_version). Cheap enough to poll. */
export function databaseStamp(): string {
  const { changes } = db.$client.prepare('SELECT total_changes() AS changes').get() as { changes: number };
  return `${db.$client.pragma('data_version', { simple: true })}:${changes}`;
}
