import { afterEach, describe, expect, it, vi } from 'vitest';
import { getYouTubeId, searchYouTube } from './youtube';

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

describe('YouTube links', () => {
  it.each([
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://youtube.com/watch?list=PL123&v=dQw4w9WgXcQ&t=42s',
    'https://m.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://music.youtube.com/watch?v=dQw4w9WgXcQ&si=abc',
    'https://youtu.be/dQw4w9WgXcQ?t=42',
    'https://www.youtube.com/shorts/dQw4w9WgXcQ',
    'https://www.youtube.com/live/dQw4w9WgXcQ?feature=share',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
  ])('reads the video id of %s', (url) => { expect(getYouTubeId(url)).toBe('dQw4w9WgXcQ'); });
  it.each([null, '', 'none', 'https://www.youtube.com/', 'https://www.youtube.com/@channel',
    'https://www.youtube.com/watch?v=short', 'https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ',
    'https://evil.example/?u=youtube.com/watch?v=dQw4w9WgXcQ', 'javascript:youtu.be/dQw4w9WgXcQ',
  ])('rejects %s', (url) => { expect(getYouTubeId(url)).toBeNull(); });
});

describe('YouTube lookup', () => {
  it('parses braces and escaped quotes inside video titles', async () => {
    vi.stubEnv('YOUTUBE_API_KEY', '');
    const title = 'A } title with "quotes" and { braces';
    const data = { contents: { twoColumnSearchResultsRenderer: { primaryContents: {
      sectionListRenderer: { contents: [{ itemSectionRenderer: { contents: [{ videoRenderer: {
        videoId: 'abcdefghijk', title: { runs: [{ text: title }] },
      } }] } }] },
    } } } };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(`var ytInitialData = ${JSON.stringify(data)};</script>`)));
    expect(await searchYouTube('song')).toEqual([expect.objectContaining({ title, videoId: 'abcdefghijk' })]);
  });

  it('reports an upstream failure instead of returning a successful empty search', async () => {
    vi.stubEnv('YOUTUBE_API_KEY', '');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 503 })));
    await expect(searchYouTube('song')).rejects.toThrow('503');
  });
});
