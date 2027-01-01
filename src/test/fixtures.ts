import type { Role } from '@/lib/constants';
import type { Song } from '@/types/models';

/** A cover with one role group per instrument and no media attached. */
export function coverSong(id: string, roles: Role[] = ['Guitar', 'Bass']): Song {
  return {
    id, title: `Song ${id}`, artist: 'Band', songsterrId: null, albumArt: 'https://example.com/art.jpg',
    lyricsUrl: 'https://example.com/lyrics', songType: 'cover', tunings: null, coverArtStoredName: null,
    createdAt: 1, customTracks: [],
    roleGroups: roles.map((role) => ({
      id: `${id}-${role}`, songId: id, role, backingTrackLink: 'none', tabVideoLink: 'none',
      backingCustomTrackId: null, tabCustomTrackId: null,
      tracks: [{ id: `${id}-${role}-track`, roleGroupId: `${id}-${role}`, instrumentName: `${role} 1`, tuning: null, tabLink: null }],
    })),
  } as unknown as Song;
}
