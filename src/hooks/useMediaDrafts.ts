"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  removeRoleGroupCustomArtifact,
  updateRoleGroupCustomArtifact,
  updateRoleGroupVideo,
} from "@/app/actions/songs";
import { useSaveBar } from "@/hooks/use-save-bar";
import { getStoredMedia, type MediaType } from "@/lib/role-media";
import type { Song } from "@/types/models";

/** Staged (unsaved) media choice for one slot of a role.
 *  Replacing either source (YouTube or file) removes the other on save. */
export type MediaDraft =
  | { kind: "youtube"; url: string }
  | { kind: "custom"; file: File; previewUrl: string };

const draftKey = (roleGroupId: string, type: MediaType) => `${roleGroupId}:${type}`;

/** Media choices that wait for the save bar, for the song that is shown. */
export function useMediaDrafts(song: Song, onRefresh: () => void) {
  // Keyed by draftKey().
  const [drafts, setDrafts] = useState<Record<string, MediaDraft>>({});
  const [isSaving, setIsSaving] = useState(false);

  function setDraft(key: string, next: MediaDraft | null) {
    setDrafts((prev) => {
      const old = prev[key];
      if (
        old?.kind === "custom" &&
        next?.kind === "custom" &&
        old.previewUrl !== next.previewUrl
      ) {
        URL.revokeObjectURL(old.previewUrl);
      }
      const copy = { ...prev };
      if (next) copy[key] = next;
      else delete copy[key];
      return copy;
    });
  }

  /** Stages a choice for one slot. Choosing the stored link again drops the draft. */
  function stageDraft(roleGroupId: string, type: MediaType, next: MediaDraft | null) {
    const stored = getStoredMedia(song, song.roleGroups.find((g) => g.id === roleGroupId), type);
    const isStoredLink =
      next?.kind === "youtube" &&
      !stored.customTrackId &&
      next.url.trim() === (stored.url ?? "").trim();
    setDraft(draftKey(roleGroupId, type), isStoredLink ? null : next);
  }

  function revertDrafts() {
    for (const d of Object.values(drafts)) {
      if (d.kind === "custom") URL.revokeObjectURL(d.previewUrl);
    }
    setDrafts({});
  }

  async function saveDrafts() {
    setIsSaving(true);
    try {
      for (const [key, draft] of Object.entries(drafts)) {
        const sep = key.lastIndexOf(":");
        const trackId = key.slice(0, sep);
        const type = key.slice(sep + 1) as MediaType;
        const rg = song.roleGroups.find((g) => g.id === trackId);
        const boundId = getStoredMedia(song, rg, type).customTrackId;

        if (draft.kind === "youtube") {
          const res = await updateRoleGroupVideo(trackId, type, draft.url.trim() || null);
          if (!res.success) throw new Error(res.error || "Failed to save video link");
          if (boundId) {
            const removed = await removeRoleGroupCustomArtifact(trackId, type);
            if (!removed.success) throw new Error(removed.error || "Failed to remove previous file");
          }
        } else if (draft.kind === "custom") {
          const form = new FormData();
          form.append("songId", song.id);
          form.append("role", rg?.role ?? "Other");
          form.append("label", draft.file.name.replace(/\.[^.]+$/, ""));
          form.append("file", draft.file);
          form.append("kind", type);
          const res = await fetch("/api/uploads", { method: "POST", body: form });
          if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.error || `Upload failed (${res.status})`);
          }
          const data = await res.json();
          const bind = await updateRoleGroupCustomArtifact(trackId, type, data.track.id);
          if (!bind.success) throw new Error(bind.error || "Failed to attach file");
        }
        setDraft(key, null);
      }
      toast.success("Media updated");
      onRefresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save media");
      throw e; // stay dirty so Save can be retried
    } finally {
      setIsSaving(false);
    }
  }

  const hasDrafts = Object.keys(drafts).length > 0;
  useSaveBar(
    "song-media",
    hasDrafts || isSaving
      ? {
          label: "Backing & tab media",
          isDirty: hasDrafts,
          isSaving,
          onSave: saveDrafts,
          onRevert: revertDrafts,
        }
      : null
  );

  // Drafts belong to one song. Sessions reuse the dashboard when the song
  // changes, so drop them then (and on unmount) instead of saving them to the
  // next song.
  const draftsRef = useRef(drafts);
  useEffect(() => {
    draftsRef.current = drafts;
  });
  useEffect(() => {
    return () => {
      for (const d of Object.values(draftsRef.current)) {
        if (d.kind === "custom") URL.revokeObjectURL(d.previewUrl);
      }
      setDrafts({});
    };
  }, [song.id]);

  return {
    getDraft: (roleGroupId: string, type: MediaType): MediaDraft | null =>
      drafts[draftKey(roleGroupId, type)] ?? null,
    stageDraft,
  };
}
