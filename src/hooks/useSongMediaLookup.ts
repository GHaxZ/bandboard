"use client";

import { useEffect, useRef, useState } from "react";
import { lazyLoadTrackMedia, refreshSongMetadata } from "@/app/actions/songs";
import type { Song } from "@/types/models";

// Module-scoped set so we only attempt lazy-load once per roleGroup per session.
const attemptedLazy = new Set<string>();
// Module-scoped set so metadata backfill runs once per song per session.
const attemptedMetaBackfill = new Set<string>();

/** Looks up missing videos for the open tab, and missing song details. */
export function useSongMediaLookup(song: Song, activeTrackId: string, onRefresh: () => void) {
  const [isLazyLoading, setIsLazyLoading] = useState(false);
  const loadingRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Lazy-load missing YT media for the active standard role group
  useEffect(() => {
    const standardRoleGroups = song.roleGroups.filter((rg) => rg.role !== "Other");
    const activeRoleGroup = standardRoleGroups.find((rg) => rg.id === activeTrackId);

    if (!activeRoleGroup) return;

    const needsBacking = activeRoleGroup.backingTrackLink === null;
    const needsTabVideo = activeRoleGroup.tabVideoLink === null;

    if (
      (needsBacking || needsTabVideo) &&
      !isLazyLoading &&
      !loadingRef.current &&
      !attemptedLazy.has(activeRoleGroup.id)
    ) {
      loadingRef.current = true;
      setIsLazyLoading(true);
      attemptedLazy.add(activeRoleGroup.id);

      lazyLoadTrackMedia(activeRoleGroup.id)
        .then((res) => {
          loadingRef.current = false;
          if (!isMountedRef.current) return;
          setIsLazyLoading(false);
          if (res.success) onRefresh();
        })
        .catch((err) => {
          loadingRef.current = false;
          console.error("Lazy loading track media failed:", err);
          if (isMountedRef.current) {
            setIsLazyLoading(false);
            }
        });
    }
  }, [song.roleGroups, activeTrackId, isLazyLoading, onRefresh]);

  // Backfill missing metadata for legacy rows — once per song per session, so
  // revisits don't burn RATE_LIMITS.scrape when the scrape finds nothing.
  useEffect(() => {
    if (
      song &&
      !attemptedMetaBackfill.has(song.id) &&
      (!song.albumArt || !song.lyricsUrl)
    ) {
      attemptedMetaBackfill.add(song.id);
      refreshSongMetadata(song.id)
        .then((res) => {
          if (res.success && isMountedRef.current) onRefresh();
        })
        .catch((err) => console.error("Metadata refresh failed:", err));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [song.id]);

  return { isLazyLoading };
}
