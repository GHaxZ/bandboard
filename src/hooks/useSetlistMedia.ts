"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getSongDetails, lazyLoadTrackMedia } from "@/app/actions/songs";
import { resolveBackingMedia } from "@/lib/backing-media";
import type { Role } from "@/lib/constants";
import { getYouTubeId } from "@/lib/youtube";
import type { ProgressMap, RehearsalDetails, Song } from "@/types/models";

/** The setlist in playing order, with songs updated by lookups made here. */
export function useSetlistQueue(rehearsal: RehearsalDetails) {
  // Songs refreshed after an in-session lazy media load override the props.
  const [songOverrides, setSongOverrides] = useState<Record<string, Song>>({});
  const queue = useMemo(
    () =>
      [...rehearsal.rehearsalSongs]
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((rs) => ({ ...rs, song: songOverrides[rs.songId] ?? rs.song })),
    [rehearsal.rehearsalSongs, songOverrides]
  );

  const updateSong = useCallback(
    (song: Song) => setSongOverrides((prev) => ({ ...prev, [song.id]: song })),
    []
  );
  return { queue, updateSong };
}

/** What to play for the current song, looking up missing videos on the way. */
export function useSetlistMedia(
  currentSong: Song | undefined,
  instrumentPreference: Role,
  progressMap: ProgressMap,
  updateSong: (song: Song) => void
) {
  // The role group matching the requested instrument (covers only).
  const preferredRoleGroup = useMemo(
    () =>
      currentSong && currentSong.songType === "cover"
        ? currentSong.roleGroups.find(
            (rg) =>
              rg.role !== "Other" &&
              rg.role.toLowerCase() === instrumentPreference.toLowerCase()
          )
        : undefined,
    [currentSong, instrumentPreference]
  );
  // Role groups whose lazy lookup failed (rate limit, network) — they stop
  // counting as "searching" so the ladder fallback / no-video path resumes.
  const [lazyFailedIds, setLazyFailedIds] = useState<Set<string>>(new Set());
  // True when the requested instrument's group exists but its media still
  // needs a first-time lookup (null links = never searched, vs 'none'
  // sentinel = searched with no results). Computable during render, so the
  // spinner can appear before the fetch effect has run — no overlay flash.
  const preferredUncached = useMemo(
    () =>
      !!preferredRoleGroup &&
      preferredRoleGroup.backingCustomTrackId === null &&
      preferredRoleGroup.tabCustomTrackId === null &&
      !getYouTubeId(preferredRoleGroup.backingTrackLink) &&
      !getYouTubeId(preferredRoleGroup.tabVideoLink) &&
      (preferredRoleGroup.backingTrackLink === null ||
        preferredRoleGroup.tabVideoLink === null),
    [preferredRoleGroup]
  );
  // Memoized so useAutoplayEngine's internal memos (renderMedia, mute/solo
  // wiring) don't churn on every render — without this, the 60fps multitrack
  // tick re-renders the entire autoplay tree each frame.
  const backingMedia = useMemo(() => {
    const resolved = currentSong
      ? resolveBackingMedia(currentSong, instrumentPreference, progressMap[currentSong.id])
      : { kind: 'none' as const };
    // Single-practice parity: if the requested instrument's own role group
    // exists but has no usable media yet, don't silently fall back to another
    // instrument's cached video — surface the missing-media path instead
    // (loading spinner while the lookup runs, ladder fallback on failure).
    if (preferredRoleGroup && preferredUncached && !lazyFailedIds.has(preferredRoleGroup.id)) {
      return { kind: 'none' as const };
    }
    return resolved;
  }, [currentSong, instrumentPreference, progressMap, preferredRoleGroup, preferredUncached, lazyFailedIds]);

  // Lazy-fill uncached cover media: preferred instrument's role group first,
  // then remaining groups one at a time. Mirrors detail-page/single-practice
  // behavior so uncached songs play instead of being skipped.
  const [lazyLoadingRoleId, setLazyLoadingRoleId] = useState<string | null>(null);
  const lazyInflightRef = useRef<string | null>(null);
  const lazyAttemptedRef = useRef(new Set<string>());

  // Finishing an earlier song's lookup must also unblock the selected song.
  useEffect(() => {
    if (!currentSong || currentSong.songType !== "cover") return;
    if (lazyInflightRef.current) return;
    const standard = currentSong.roleGroups.filter((rg) => rg.role !== "Other");
    const preferred = standard.find(
      (rg) => rg.role.toLowerCase() === instrumentPreference.toLowerCase()
    );
    const ordered = preferred
      ? [preferred, ...standard.filter((g) => g.id !== preferred.id)]
      : standard;
    const next = ordered.find(
      (rg) =>
        !lazyAttemptedRef.current.has(rg.id) &&
        !lazyFailedIds.has(rg.id) &&
        (rg.backingTrackLink === null || rg.tabVideoLink === null)
    );
    if (!next) return;
    lazyInflightRef.current = next.id;
    setLazyLoadingRoleId(next.id);
    lazyLoadTrackMedia(next.id)
      .then((res) => {
        if (!res.success) {
          // Stop showing the spinner and try the remaining role groups.
          setLazyFailedIds((prev) => new Set(prev).add(next.id));
          return;
        }
        lazyAttemptedRef.current.add(next.id);
        return getSongDetails(currentSong.id).then((updated) => {
          if (updated) {
            updateSong(updated);
          }
        });
      })
      .catch((err) => {
        console.error("Lazy media load failed:", err);
        setLazyFailedIds((prev) => new Set(prev).add(next.id));
      })
      .finally(() => {
        lazyInflightRef.current = null;
        setLazyLoadingRoleId(null);
      });
  }, [currentSong, instrumentPreference, lazyLoadingRoleId, lazyFailedIds, updateSong]);

  const isLazyLoading = lazyLoadingRoleId !== null;
  // Render-time derivation: true the instant the requested instrument's media
  // is missing-but-fetchable, even before the fetch effect has run — prevents
  // a one-frame flash of the "No Backing Track Found" overlay.
  const preferredSearching =
    preferredUncached &&
    !!preferredRoleGroup &&
    !lazyFailedIds.has(preferredRoleGroup.id);
  const isMediaSearching = isLazyLoading || preferredSearching;
  const loadingRg = currentSong?.roleGroups.find((g) => g.id === lazyLoadingRoleId);
  const lazyLoadingText = !loadingRg
    ? "Searching YouTube..."
    : loadingRg.backingTrackLink === null
      ? "Searching YouTube backing track..."
      : loadingRg.role === "Vocals"
        ? "Searching original song..."
        : "Searching YouTube lesson...";

  return { backingMedia, isMediaSearching, lazyLoadingText };
}
