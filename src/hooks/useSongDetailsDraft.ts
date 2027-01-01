"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { updateOriginalMetadata } from "@/app/actions/songs";
import { saveScratchpadNotes } from "@/app/actions/user";
import { getCoverArtUrl } from "@/components/CoverArt";
import type { Song } from "@/types/models";

function tuningsEqual(a: Record<string, string>, b: Record<string, string>): boolean {
  const ka = Object.keys(a);
  return ka.length === Object.keys(b).length && ka.every((k) => a[k] === b[k]);
}

/** Unsaved title, artist, tunings, cover art and notes of an original song. */
export function useSongDetailsDraft(song: Song, initialScratchpadNotes: string) {
  const [titleDraft, setTitleDraft] = useState(song.title);
  const [artistDraft, setArtistDraft] = useState(song.artist);
  const [tuningsDraft, setTuningsDraft] = useState<Record<string, string>>(song.tunings ?? {});
  const [coverArtFile, setCoverArtFile] = useState<File | null>(null);
  const [coverArtMarkedForRemoval, setCoverArtMarkedForRemoval] = useState(false);
  const [notesDraft, setNotesDraft] = useState(initialScratchpadNotes);

  // Refs to defer clearing cover-art draft state until `song` prop reflects the save.
  // Prevents flicker: keeps the blob URL visible until the new stored name arrives.
  const uploadedCoverArtRef = useRef<string | null>(null);
  const removedCoverArtRef = useRef(false);

  // Clear cover-art draft state only after `song` prop reflects the saved value.
  // This prevents flicker: the blob URL remains visible until the new stored name arrives.
  useEffect(() => {
    if (uploadedCoverArtRef.current && song.coverArtStoredName === uploadedCoverArtRef.current) {
      setCoverArtFile(null);
      uploadedCoverArtRef.current = null;
    }
    if (removedCoverArtRef.current && song.coverArtStoredName === null) {
      setCoverArtMarkedForRemoval(false);
      removedCoverArtRef.current = false;
    }
  }, [song.coverArtStoredName]);

  const isDirty =
    titleDraft !== song.title ||
    artistDraft !== song.artist ||
    !tuningsEqual(tuningsDraft, song.tunings ?? {}) ||
    coverArtFile !== null ||
    coverArtMarkedForRemoval ||
    notesDraft !== initialScratchpadNotes;

  // Object URL created in an effect (and revoked on change/unmount) — creating
  // it in the render body leaked a new URL per render while a file was selected.
  const [coverArtBlobUrl, setCoverArtBlobUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!coverArtFile) {
      setCoverArtBlobUrl(null);
      return;
    }
    const url = URL.createObjectURL(coverArtFile);
    setCoverArtBlobUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [coverArtFile]);

  const coverArtPreview = coverArtBlobUrl
    ? coverArtBlobUrl
    : coverArtMarkedForRemoval
      ? null
      : getCoverArtUrl(song);

  function selectCoverArt(file: File) {
    setCoverArtFile(file);
    setCoverArtMarkedForRemoval(false);
  }

  function removeCoverArt() {
    setCoverArtFile(null);
    setCoverArtMarkedForRemoval(true);
  }

  function discard() {
    setTitleDraft(song.title);
    setArtistDraft(song.artist);
    setTuningsDraft(song.tunings ?? {});
    setCoverArtFile(null);
    setCoverArtMarkedForRemoval(false);
    setNotesDraft(initialScratchpadNotes);
  }

  /** Saves title, artist, tunings and cover art. Reports its own errors and
   *  returns false when the rest of the save should stop. */
  async function saveDetails(): Promise<boolean> {
    // Metadata
    const metaPatch: { title?: string; artist?: string; tunings?: Record<string, string> | null; coverArtStoredName?: string | null } = {};
    if (titleDraft !== song.title) metaPatch.title = titleDraft;
    if (artistDraft !== song.artist) metaPatch.artist = artistDraft;
    if (!tuningsEqual(tuningsDraft, song.tunings ?? {})) {
      metaPatch.tunings = Object.keys(tuningsDraft).length > 0 ? tuningsDraft : null;
    }
    if (coverArtMarkedForRemoval) {
      metaPatch.coverArtStoredName = null;
    }
    if (Object.keys(metaPatch).length > 0) {
      const res = await updateOriginalMetadata(song.id, metaPatch);
      if (!res.success) {
        toast.error("Failed to save metadata: " + res.error);
        return false;
      }
    }

    // Cover art upload (if a new file was selected)
    if (coverArtFile) {
      const form = new FormData();
      form.append("songId", song.id);
      form.append("file", coverArtFile);
      const res = await fetch("/api/cover-art", { method: "POST", body: form });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error("Cover art upload failed: " + (data.error || res.statusText));
        return false;
      }
      const data = await res.json();
      uploadedCoverArtRef.current = data.storedName;
      // ponytail: don't clear coverArtFile yet — keep blob URL visible until song prop updates.
    }
    // Cover art removal
    if (coverArtMarkedForRemoval) {
      removedCoverArtRef.current = true;
      // ponytail: don't clear coverArtMarkedForRemoval yet — keep null preview until song prop updates.
    }
    return true;
  }

  async function saveNotes() {
    if (notesDraft === initialScratchpadNotes) return;
    const res = await saveScratchpadNotes(song.id, notesDraft);
    if (!res.success) throw new Error(res.error || "Failed to save notes");
  }

  return {
    title: titleDraft,
    setTitle: setTitleDraft,
    artist: artistDraft,
    setArtist: setArtistDraft,
    tunings: tuningsDraft,
    setTunings: setTuningsDraft,
    notes: notesDraft,
    setNotes: setNotesDraft,
    coverArtPreview,
    selectCoverArt,
    removeCoverArt,
    isDirty,
    discard,
    saveDetails,
    saveNotes,
  };
}
