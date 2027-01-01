"use client";

import { Play, Video } from "lucide-react";
import { MediaPanel } from "./MediaPanel";
import type { MediaDraft } from "@/hooks/useMediaDrafts";
import { getStoredMedia, type CustomMediaSource, type MediaType } from "@/lib/role-media";
import { getYouTubeId } from "@/lib/youtube";
import type { RoleGroup, Song } from "@/types/models";

/** The backing track and the lesson video of one instrument. */
export function RoleMediaPanels({
  song,
  roleGroup,
  getDraft,
  coverArtUrl,
  isLazyLoading,
  onOpen,
}: {
  song: Song;
  roleGroup: RoleGroup;
  getDraft: (roleGroupId: string, type: MediaType) => MediaDraft | null;
  coverArtUrl: string | null;
  isLazyLoading: boolean;
  onOpen: (type: MediaType) => void;
}) {
  // Panels show exactly what Save will store, so a staged file, link or
  // removal updates the preview at once.
  function slotView(type: MediaType) {
    const draft = getDraft(roleGroup.id, type);
    const stored = getStoredMedia(song, roleGroup, type);
    const url = draft?.kind === "youtube" ? draft.url.trim() || null : stored.url;

    let custom: CustomMediaSource | null = null;
    if (draft?.kind === "custom") {
      custom = {
        key: draft.previewUrl,
        src: draft.previewUrl,
        isVideo: draft.file.type.startsWith("video/"),
        label: draft.file.name,
      };
    } else if (!draft && stored.customTrack) {
      custom = {
        key: stored.customTrack.id,
        src: `/api/uploads/${stored.customTrack.id}`,
        isVideo: stored.customTrack.isVideo,
        label: stored.customTrack.label,
      };
    }

    return { custom, videoId: url ? getYouTubeId(url) : null, hasDraft: !!draft };
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Backing Track */}
      <MediaPanel
        title={
          roleGroup.role === "Vocals"
            ? "Backing Track (Instrumental)"
            : "Backing Track"
        }
        icon={Play}
        {...slotView("backing")}
        hasLink={!!roleGroup.backingTrackLink}
        loadingText="Searching YouTube backing track..."
        emptyText="No backing track link found."
        ctaText="Search Backing Track"
        coverArtUrl={coverArtUrl}
        isLazyLoading={isLazyLoading}
        onOpen={() => onOpen("backing")}
      />

      {/* Tab/Reference Video */}
      <MediaPanel
        title={
          roleGroup.role === "Vocals"
            ? "Original Song (Vocal Reference)"
            : roleGroup.role === "Piano/Keyboard"
              ? "Video Lesson / Cover"
              : "Tab Video Lesson"
        }
        icon={Video}
        {...slotView("tab")}
        hasLink={!!roleGroup.tabVideoLink}
        loadingText={
          roleGroup.role === "Vocals"
            ? "Searching original song..."
            : "Searching YouTube lesson..."
        }
        emptyText={
          roleGroup.role === "Vocals"
            ? "No video reference found."
            : "No video lesson or cover found."
        }
        ctaText={
          roleGroup.role === "Vocals"
            ? "Search Original Song"
            : roleGroup.role === "Piano/Keyboard"
              ? "Search Video Lesson"
              : "Search Tab Video"
        }
        coverArtUrl={coverArtUrl}
        isLazyLoading={isLazyLoading}
        onOpen={() => onOpen("tab")}
      />
    </div>
  );
}
