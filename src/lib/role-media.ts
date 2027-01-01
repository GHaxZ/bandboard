import { NO_VIDEO_SENTINEL } from "@/lib/constants";
import type { CustomTrack, RoleGroup, Song } from "@/types/models";

export type MediaType = "backing" | "tab";

/** An uploaded (or staged) file, ready for CustomMediaPreview. */
export interface CustomMediaSource {
  key: string;
  src: string;
  isVideo: boolean;
  label: string;
}

/** What is stored in one media slot of a role: a video link or an uploaded file. */
export interface StoredMedia {
  /** Null when nothing is stored or the lookup found no video. */
  url: string | null;
  customTrackId: string | null;
  customTrack: CustomTrack | null;
}

export function getStoredMedia(
  song: Pick<Song, "customTracks">,
  roleGroup: RoleGroup | undefined,
  type: MediaType
): StoredMedia {
  const link = type === "backing" ? roleGroup?.backingTrackLink : roleGroup?.tabVideoLink;
  const customTrackId =
    (type === "backing" ? roleGroup?.backingCustomTrackId : roleGroup?.tabCustomTrackId) ?? null;
  return {
    url: link && link !== NO_VIDEO_SENTINEL ? link : null,
    customTrackId,
    customTrack: customTrackId
      ? song.customTracks?.find((t) => t.id === customTrackId) ?? null
      : null,
  };
}
