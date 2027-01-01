"use client";

import { useEffect, useRef, useState } from "react";
import type { Song } from "@/types/models";

/** Tab value for the "Other" role, whose instruments share one tab. */
export const OTHER_TAB = "other-tab";

/** Which instrument tab is open: from the URL, else the member's instrument. */
export function useActiveRoleTab(song: Song, preferredInstrument?: string, activeRole?: string) {
  const [activeTrackId, setActiveTrackId] = useState<string>("");
  const [selectedOtherTrackId, setSelectedOtherTrackId] = useState<string>("");
  const [initializedSongId, setInitializedSongId] = useState<string | null>(null);
  const lastPreferredRef = useRef(preferredInstrument);

  // Sync activeTrackId when activeRole prop changes (URL-driven)
  useEffect(() => {
    if (activeRole) {
      // OTHER_TAB is a synthetic tab value; the real "Other" roleGroup id
      // matches no TabsTrigger, so it must never be assigned as activeTrackId.
      if (activeRole.toLowerCase() === "other") {
        if (
          song.roleGroups.some(
            (rg) => rg.role === "Other" && rg.tracks.length > 0
          )
        ) {
          setActiveTrackId(OTHER_TAB);
        }
        return;
      }
      const matching = song.roleGroups.find(
        (rg) =>
          rg.role !== "Other" &&
          rg.role.toLowerCase() === activeRole.toLowerCase()
      );
      if (matching) {
        setActiveTrackId(matching.id);
      }
    }
  }, [activeRole, song.roleGroups]);

  // Smart initialization on song / preference change
  useEffect(() => {
    const standardRoleGroups = song.roleGroups.filter((rg) => rg.role !== "Other");
    const otherRoleGroup = song.roleGroups.find((rg) => rg.role === "Other");
    const otherTracks = otherRoleGroup?.tracks || [];

    if (song.id !== initializedSongId || lastPreferredRef.current !== preferredInstrument) {
      const preferredRole = preferredInstrument || "Guitar";

      if (activeRole) {
        const matching = song.roleGroups.find(
          (rg) => rg.role.toLowerCase() === activeRole.toLowerCase()
        );
        if (matching) {
          setActiveTrackId(matching.id);
          setInitializedSongId(song.id);
          lastPreferredRef.current = preferredInstrument;
          return;
        } else if (activeRole.toLowerCase() === "other" && otherTracks.length > 0) {
          setActiveTrackId(OTHER_TAB);
          setSelectedOtherTrackId(otherTracks[0].id);
          setInitializedSongId(song.id);
          lastPreferredRef.current = preferredInstrument;
          return;
        }
      }

      const matchingRoleGroup = standardRoleGroups.find(
        (rg) => rg.role.toLowerCase() === preferredRole.toLowerCase()
      );

      if (matchingRoleGroup) {
        setActiveTrackId(matchingRoleGroup.id);
      } else if (standardRoleGroups.length > 0) {
        setActiveTrackId(standardRoleGroups[0].id);
      } else if (otherTracks.length > 0) {
        setActiveTrackId(OTHER_TAB);
        setSelectedOtherTrackId(otherTracks[0].id);
      }
      setInitializedSongId(song.id);
      lastPreferredRef.current = preferredInstrument;
    } else if (activeTrackId === OTHER_TAB && !selectedOtherTrackId && otherTracks.length > 0) {
      setSelectedOtherTrackId(otherTracks[0].id);
    }
  }, [song, activeTrackId, selectedOtherTrackId, initializedSongId, preferredInstrument, activeRole]);

  return { activeTrackId, setActiveTrackId, selectedOtherTrackId, setSelectedOtherTrackId };
}
