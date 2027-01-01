import { expect, test } from 'vitest';
import { coverSong } from '@/test/fixtures';
import type { CustomTrack } from '@/types/models';
import { getStoredMedia } from './role-media';

const song = coverSong('s');
const group = song.roleGroups[0];

test('a lookup without a result counts as no link', () => {
  expect(getStoredMedia(song, { ...group, backingTrackLink: 'none' }, 'backing')).toEqual({ url: null, customTrackId: null, customTrack: null });
  expect(getStoredMedia(song, undefined, 'tab').url).toBeNull();
});

test('each slot reads its own link and file', () => {
  const file = { id: 'file' } as CustomTrack;
  const rg = { ...group, backingTrackLink: 'https://youtu.be/a', tabVideoLink: 'https://youtu.be/b', tabCustomTrackId: 'file' };
  expect(getStoredMedia({ customTracks: [file] }, rg, 'backing')).toEqual({ url: 'https://youtu.be/a', customTrackId: null, customTrack: null });
  expect(getStoredMedia({ customTracks: [file] }, rg, 'tab')).toEqual({ url: 'https://youtu.be/b', customTrackId: 'file', customTrack: file });
  expect(getStoredMedia({ customTracks: [] }, rg, 'tab').customTrack).toBeNull();
});
