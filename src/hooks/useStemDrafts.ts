"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { deleteCustomTrack, updateCustomTrack } from "@/app/actions/customTracks";
import type { Role } from "@/lib/constants";
import { uuid } from "@/lib/utils";
import type { CustomTrack } from "@/types/models";

/** Unsaved stem changes of an original song: edits, deletions and new files. */
export function useStemDrafts(songId: string, tracks: CustomTrack[], onRefresh: () => void) {
  // Playback re-renders every frame. Index saved tracks once per server refresh
  // so dirty checks and draft reconciliation don't repeatedly scan the array.
  const savedTracksById = useMemo(() => new Map(tracks.map((t) => [t.id, t])), [tracks]);

  const [stemDrafts, setStemDrafts] = useState<CustomTrack[]>(tracks);
  const [deletedStemIds, setDeletedStemIds] = useState<Set<string>>(new Set());

  // Pending stems — files selected in UploadTrackDialog that haven't been uploaded yet.
  // They show as drafts in the list and are uploaded on Save All.
  const pendingFilesRef = useRef<Map<string, File>>(new Map());
  const blobUrlsRef = useRef<Map<string, string>>(new Map());
  const [pendingStemIds, setPendingStemIds] = useState<Set<string>>(new Set());
  // Keep committed uploads visible until refreshed server props include them.
  const uploadedStemIdsRef = useRef(new Set<string>());

  // Keep drafts in sync when server data refreshes (e.g. after upload).
  useEffect(() => {
    const serverIds = new Set(savedTracksById.keys());
    for (const id of serverIds) uploadedStemIdsRef.current.delete(id);
    const uploadedIds = new Set(uploadedStemIdsRef.current);
    setStemDrafts((prev) => {
      // Preserve draft edits (role, label, startOffset) for stems that still exist,
      // but update duration from server (probed value).
      const preserved = prev
        .filter((t) => serverIds.has(t.id) || pendingStemIds.has(t.id) || uploadedIds.has(t.id))
        .map((t) => {
          const server = savedTracksById.get(t.id);
          return server ? { ...t, duration: server.duration } : t;
        });
      const preservedIds = new Set(preserved.map((t) => t.id));
      const newOnes = tracks.filter((t) => !preservedIds.has(t.id));
      return [...preserved, ...newOnes];
    });
    // Clean up deleted IDs that no longer exist on the server (already deleted).
    setDeletedStemIds((prev) => {
      const next = new Set(prev);
      for (const id of next) {
        if (!serverIds.has(id)) next.delete(id);
      }
      return next;
    });
  }, [tracks, savedTracksById, pendingStemIds]);

  const probedRef = useRef(new Set<string>());

  const activeStems = useMemo(
    () => stemDrafts.filter((t) => !deletedStemIds.has(t.id)),
    [stemDrafts, deletedStemIds]
  );

  const getStreamUrl = useCallback((id: string) => {
    const file = pendingFilesRef.current.get(id);
    if (file) {
      if (!blobUrlsRef.current.has(id)) {
        blobUrlsRef.current.set(id, URL.createObjectURL(file));
      }
      return blobUrlsRef.current.get(id)!;
    }
    return `/api/uploads/${id}`;
  }, []);

  // Revoke any leftover pending-stem blob URLs on unmount (leaving via Back
  // skips the Discard/Save cleanup paths). Consuming paths delete entries as
  // they use them, so this only sees genuinely unreleased URLs.
  useEffect(() => {
    const urls = blobUrlsRef.current; // same Map instance for the component's lifetime
    return () => {
      for (const url of urls.values()) URL.revokeObjectURL(url);
      urls.clear();
    };
  }, []);

  const isDirty = stemDrafts.some((t) => {
    // Pending stems (not yet uploaded) always count as dirty.
    if (pendingStemIds.has(t.id)) return true;
    const saved = savedTracksById.get(t.id);
    if (!saved) return false;
    return (
      t.startOffset !== saved.startOffset ||
      t.role !== saved.role ||
      t.label !== saved.label
    );
  }) || deletedStemIds.size > 0;

  const moveStem = useCallback((trackId: string, newStartOffset: number) => {
    setStemDrafts((prev) =>
      prev.map((t) => (t.id === trackId ? { ...t, startOffset: newStartOffset } : t))
    );
  }, []);

  const setProbedDuration = useCallback(
    (trackId: string, duration: number) => {
      if (probedRef.current.has(trackId)) return;
      if (!isFinite(duration) || duration <= 0) return;
      probedRef.current.add(trackId);
      // Update local draft immediately so the UI shows the correct duration
      setStemDrafts((prev) =>
        prev.map((t) => (t.id === trackId ? { ...t, duration } : t))
      );
      // Only persist duration to server for non-pending stems
      if (!pendingStemIds.has(trackId)) {
        updateCustomTrack(trackId, { duration })
          .then(() => onRefresh())
          .catch((e) => console.error("Failed to save track duration:", e));
      }
    },
    [onRefresh, pendingStemIds]
  );

  const setStemRole = useCallback((trackId: string, newRole: Role) => {
    setStemDrafts((prev) =>
      prev.map((t) => (t.id === trackId ? { ...t, role: newRole } : t))
    );
  }, []);

  const setStemLabel = useCallback((trackId: string, newLabel: string) => {
    setStemDrafts((prev) =>
      prev.map((t) => (t.id === trackId ? { ...t, label: newLabel } : t))
    );
  }, []);

  const deleteStem = useCallback(
    (trackId: string) => {
      if (pendingStemIds.has(trackId)) {
        // Pending stem (file selected, not yet uploaded): drop the draft
        // entirely instead of marking it deleted — otherwise Save All would
        // still upload it and then deleteCustomTrack(trackId) would
        // no-op against a temp id, resurrecting the stem in the library.
        setStemDrafts((prev) => prev.filter((t) => t.id !== trackId));
        setPendingStemIds((prev) => {
          const next = new Set(prev);
          next.delete(trackId);
          return next;
        });
        const url = blobUrlsRef.current.get(trackId);
        if (url) URL.revokeObjectURL(url);
        blobUrlsRef.current.delete(trackId);
        pendingFilesRef.current.delete(trackId);
        return;
      }
      setDeletedStemIds((prev) => new Set(prev).add(trackId));
    },
    [pendingStemIds]
  );

  /** Adds a selected file as a draft. It is uploaded on save. */
  function addPendingStem(file: File, role: Role, label: string) {
    const tempId = `pending-${uuid()}`;
    const now = Date.now();
    const draftTrack: CustomTrack = {
      id: tempId,
      songId,
      role,
      label,
      fileName: file.name,
      storedName: "",
      mimeType: file.type,
      sizeBytes: file.size,
      duration: null,
      startOffset: 0,
      isVideo: file.type.startsWith('video/'),
      createdAt: now,
    };
    pendingFilesRef.current.set(tempId, file);
    setStemDrafts((prev) => [...prev, draftTrack]);
    setPendingStemIds((prev) => new Set(prev).add(tempId));
  }

  function discard() {
    // Clean up pending stems (revoke blob URLs, discard file refs).
    for (const id of pendingStemIds) {
      const url = blobUrlsRef.current.get(id);
      if (url) URL.revokeObjectURL(url);
      pendingFilesRef.current.delete(id);
    }
    blobUrlsRef.current.clear();
    setPendingStemIds(new Set());
    setStemDrafts(tracks);
    setDeletedStemIds(new Set());
  }

  /** Saves edits, uploads new files, then deletes. Throws on the first failure. */
  async function save() {
    // Stem edits (role, label, startOffset)
    for (const draft of stemDrafts) {
      if (deletedStemIds.has(draft.id)) continue;
      const saved = savedTracksById.get(draft.id);
      if (!saved) continue;
      const patch: Partial<{ role: Role; label: string; startOffset: number }> = {};
      if (draft.role !== saved.role) patch.role = draft.role;
      if (draft.label !== saved.label) patch.label = draft.label;
      if (draft.startOffset !== saved.startOffset) patch.startOffset = draft.startOffset;
      if (Object.keys(patch).length > 0) {
        const res = await updateCustomTrack(draft.id, patch);
        if (!res.success) throw new Error(res.error ?? "Stem update failed");
      }
    }

    // Upload pending stems (deferred from UploadTrackDialog)
    for (const draft of stemDrafts) {
      if (!pendingStemIds.has(draft.id)) continue;
      const file = pendingFilesRef.current.get(draft.id);
      if (!file) continue;
      const form = new FormData();
      form.append("songId", songId);
      form.append("role", draft.role);
      form.append("label", draft.label);
      form.append("file", file);
      form.append("kind", "stem");
      form.append("startOffset", String(draft.startOffset));
      if (draft.duration !== null) form.append("duration", String(draft.duration));
      const res = await fetch("/api/uploads", { method: "POST", body: form });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Stem upload failed (${res.status})`);
      }
      const data = await res.json();
      const realTrack = data.track as CustomTrack;
      uploadedStemIdsRef.current.add(realTrack.id);
      // Replace pending ID with real track ID in drafts
      setStemDrafts((prev) =>
        prev.map((t) =>
          t.id === draft.id
            ? { ...realTrack, role: draft.role, label: draft.label, startOffset: draft.startOffset, duration: t.duration ?? realTrack.duration }
            : t
        )
      );
      pendingFilesRef.current.delete(draft.id);
      setPendingStemIds((prev) => {
        const next = new Set(prev);
        next.delete(draft.id);
        return next;
      });
      const blobUrl = blobUrlsRef.current.get(draft.id);
      if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrlsRef.current.delete(draft.id); }
    }
    setPendingStemIds(new Set());

    // Deleted stems
    for (const id of deletedStemIds) {
      const res = await deleteCustomTrack(id);
      if (!res.success) throw new Error(res.error ?? "Stem deletion failed");
    }
  }

  return {
    activeStems,
    isDirty,
    addPendingStem,
    moveStem,
    setStemRole,
    setStemLabel,
    setProbedDuration,
    deleteStem,
    getStreamUrl,
    discard,
    save,
  };
}
