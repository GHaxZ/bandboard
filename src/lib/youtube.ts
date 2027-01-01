import { limitedText } from "./http-response";
export interface YouTubeVideo {
  videoId: string;
  title: string;
  channelName: string;
  viewsText: string;
  viewCount: number;
  thumbnail: string;
  url: string;
}

// ---------------------------------------------------------------------------
// View-count parsing (scrape path)
// ---------------------------------------------------------------------------
function parseViews(text: string): number {
  if (!text) return 0;
  const lower = text.toLowerCase();

  let multiplier = 1;
  if (lower.includes('mio') || lower.includes('mill') || (lower.includes('m') && !lower.includes('mil'))) {
    multiplier = 1_000_000;
  } else if (lower.includes('k') || lower.includes('tsd') || lower.includes('thous') || lower.includes('mil')) {
    multiplier = 1_000;
  }

  const numMatch = lower.replace(/[^0-9.,]/g, '').trim();
  if (!numMatch) return 0;

  if (multiplier > 1) {
    const cleanNum = numMatch.replace(',', '.');
    return (parseFloat(cleanNum) || 0) * multiplier;
  }

  const cleanNum = numMatch.replace(/[.,]/g, '');
  return parseInt(cleanNum, 10) || 0;
}

// ---------------------------------------------------------------------------
// Scrape path (PLAN §14.6)
// ---------------------------------------------------------------------------
/* eslint-disable @typescript-eslint/no-explicit-any */
async function scrapeYouTube(query: string): Promise<YouTubeVideo[]> {
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) throw new Error(`YouTube scrape failed with status ${response.status}`);

    const html = await limitedText(response, 5 * 1024 * 1024);
    const startPattern = 'var ytInitialData = ';
    let startIndex = html.indexOf(startPattern);
    let patternLen = startPattern.length;
    if (startIndex === -1) {
      const altPattern = 'window["ytInitialData"] = ';
      startIndex = html.indexOf(altPattern);
      patternLen = altPattern.length;
      if (startIndex === -1) throw new Error('ytInitialData not found in HTML');
    }
    return parseYtInitialData(html, startIndex + patternLen);
  } catch (error) {
    console.error('YouTube scraping error:', error);
    // Callers distinguish an empty search from a failed request. A failure
    // must not be persisted as the permanent "no video" sentinel.
    throw error;
  }
}

function parseYtInitialData(html: string, startIndex: number): YouTubeVideo[] {
  let depth = 0;
  let endIndex = -1;
  let inString = false;
  let escaped = false;
  for (let i = startIndex; i < html.length; i++) {
    if (inString) {
      if (escaped) escaped = false;
      else if (html[i] === '\\') escaped = true;
      else if (html[i] === '"') inString = false;
      continue;
    }
    if (html[i] === '"') {
      inString = true;
      continue;
    }
    if (html[i] === '{') depth++;
    else if (html[i] === '}') {
      depth--;
      if (depth === 0) {
        endIndex = i + 1;
        break;
      }
    }
  }
  if (endIndex === -1) throw new Error('Unbalanced JSON braces in ytInitialData');

  const jsonStr = html.slice(startIndex, endIndex);
  const data = JSON.parse(jsonStr);
  const videos: YouTubeVideo[] = [];

  try {
    const contents =
      data.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents ||
      data.contents?.twoColumnSearchResultRenderer?.primaryContents?.sectionListRenderer?.contents;
    if (!contents || !Array.isArray(contents)) return [];

    const itemSection = contents.find((c: any) => c.itemSectionRenderer);
    const items = itemSection?.itemSectionRenderer?.contents;
    if (!items || !Array.isArray(items)) return [];

    for (const item of items) {
      if (item.videoRenderer) {
        const vr = item.videoRenderer;
        const videoId = vr.videoId;
        const title = vr.title?.runs?.[0]?.text || '';
        const channelName = vr.ownerText?.runs?.[0]?.text || '';
        const viewsText = vr.viewCountText?.simpleText || vr.shortViewCountText?.simpleText || '';
        const thumbnail = vr.thumbnail?.thumbnails?.[0]?.url || '';

        if (typeof videoId === 'string' && /^[a-zA-Z0-9_-]{11}$/.test(videoId) && typeof title === 'string') {
          videos.push({
            videoId,
            title,
            channelName,
            viewsText,
            viewCount: parseViews(viewsText),
            thumbnail,
            url: `https://youtube.com/watch?v=${videoId}`,
          });
        }
      }
    }
  } catch (e) {
    console.error('Error walking ytInitialData object:', e);
  }

  return videos;
}

// ---------------------------------------------------------------------------
// Official API path (PLAN §14.6)
// ---------------------------------------------------------------------------
async function apiYouTube(query: string, apiKey: string): Promise<YouTubeVideo[]> {
  try {
    const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(
      query
    )}&type=video&key=${apiKey}&maxResults=10`;
    const res = await fetch(searchUrl, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`YouTube API returned status ${res.status}`);
    const data = JSON.parse(await limitedText(res, 1024 * 1024));
    const items = data.items || [];
    const videoIds = items.map((item: any) => item.id.videoId).filter(Boolean);
    if (videoIds.length === 0) return [];

    const statsUrl = `https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${videoIds.join(
      ','
    )}&key=${apiKey}`;
    const statsRes = await fetch(statsUrl, { signal: AbortSignal.timeout(5000) });
    const statsData = statsRes.ok ? JSON.parse(await limitedText(statsRes, 1024 * 1024)) : { items: [] };
    const viewMap = new Map<string, number>();
    const viewTextMap = new Map<string, string>();
    for (const item of statsData.items || []) {
      const count = parseInt(item.statistics?.viewCount || '0', 10);
      viewMap.set(item.id, count);
      viewTextMap.set(item.id, count.toLocaleString() + ' views');
    }

    return items.map((item: any) => {
      const vId = item.id.videoId;
      const views = viewMap.get(vId) || 0;
      return {
        videoId: vId,
        title: item.snippet.title,
        channelName: item.snippet.channelTitle,
        viewsText: viewTextMap.get(vId) || '0 views',
        viewCount: views,
        thumbnail: item.snippet.thumbnails?.default?.url || '',
        url: `https://youtube.com/watch?v=${vId}`,
      };
    });
  } catch {
    console.error('YouTube API failed; falling back to search.');
    return scrapeYouTube(query);
  }
}

export async function searchYouTube(query: string): Promise<YouTubeVideo[]> {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (apiKey) return apiYouTube(query, apiKey);
  return scrapeYouTube(query);
}

// ---------------------------------------------------------------------------
// Pure URL parsing
// ---------------------------------------------------------------------------
const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com']);

/** Video id of a watch, short, live, embed or youtu.be link. Saving and playing
 *  both use this, so every link that can be saved can also be played. */
export function getYouTubeId(url: string | null | undefined): string | null {
  if (!url) return null;
  let parsed: URL;
  try { parsed = new URL(url.trim()); } catch { return null; }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
  const [first, second] = parsed.pathname.split('/').filter(Boolean);
  let id: string | null | undefined;
  if (parsed.hostname === 'youtu.be') id = first;
  else if (YOUTUBE_HOSTS.has(parsed.hostname)) {
    id = ['shorts', 'live', 'embed', 'v', 'e'].includes(first) ? second : parsed.searchParams.get('v');
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}
