"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useMultiTrackPlayer } from "@/hooks/useMultiTrackPlayer";
import { usePracticeKeyboard } from "@/hooks/usePracticeKeyboard";
import { useSaveBar } from "@/hooks/use-save-bar";
import { useSongDetailsDraft } from "@/hooks/useSongDetailsDraft";
import { useStemDrafts } from "@/hooks/useStemDrafts";
import { SEEK_STEP_S, type Role } from "@/lib/constants";
import {
  readDeviceSpeedClient,
  readDeviceVolumeClient,
  writeDeviceSpeed,
  writeDeviceVolume,
} from "@/lib/device-media";
import { usePlayerStore } from "@/stores/player-store";
import { navigateWithGuard } from "@/stores/save-bar-store";
import type { CustomTrack, Song } from "@/types/models";
import { ArrangeCard } from "./editor/ArrangeCard";
import { SongDetailsCard } from "./editor/SongDetailsCard";
import { StemsCard } from "./editor/StemsCard";
import { UploadTrackDialog } from "./UploadTrackDialog";

interface OriginalEditorProps {
  song: Song;
  tracks: CustomTrack[];
  preferredInstrument: Role;
  initialScratchpadNotes: string;
  onRefresh: () => void;
}

export function OriginalEditor({
  song,
  tracks,
  preferredInstrument,
  initialScratchpadNotes,
  onRefresh,
}: OriginalEditorProps) {
  const router = useRouter();
  const details = useSongDetailsDraft(song, initialScratchpadNotes);
  const stems = useStemDrafts(song.id, tracks, onRefresh);
  const { activeStems } = stems;

  const [mutedTrackIds, setMutedTrackIds] = useState<Set<string>>(new Set());
  const [soloTrackIds, setSoloTrackIds] = useState<Set<string>>(new Set());
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const volume = usePlayerStore((s) => s.volume);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const speed = usePlayerStore((s) => s.speed);
  const setSpeed = usePlayerStore((s) => s.setSpeed);
  const reset = usePlayerStore((s) => s.reset);

  // Device volume/speed live in cookies (see lib/device-media.ts). Hydrate
  // once on mount so the editor matches practice modes; persist changes.
  useEffect(() => {
    setVolume(readDeviceVolumeClient());
    setSpeed(readDeviceSpeedClient());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const mediaPersistSkipRef = useRef(true);
  useEffect(() => {
    if (mediaPersistSkipRef.current) {
      mediaPersistSkipRef.current = false;
      return;
    }
    writeDeviceVolume(volume);
    writeDeviceSpeed(speed);
  }, [volume, speed]);

  useEffect(() => {
    reset();
    return () => reset();
  }, [reset]);

  const player = useMultiTrackPlayer({
    tracks: activeStems,
    mutedTrackIds,
    soloTrackIds,
  });

  usePracticeKeyboard({
    onPlayPause: () => player.playPause(),
    onSeekBackward: () => player.seekBy(-SEEK_STEP_S),
    onSeekForward: () => player.seekBy(SEEK_STEP_S),
  });

  useSaveBar("original-editor", {
    label: "Original song editor",
    isDirty: details.isDirty || stems.isDirty,
    isSaving,
    onSave: handleSaveAll,
    onRevert: handleDiscard,
  });

  // Only guitar and bass have a tuning.
  const tuningRoles = (["Guitar", "Bass"] as const).filter((role) =>
    activeStems.some((t) => t.role === role)
  );

  function handleStemDelete(trackId: string) {
    stems.deleteStem(trackId);
    for (const setIds of [setMutedTrackIds, setSoloTrackIds]) {
      setIds((prev) => {
        const next = new Set(prev);
        next.delete(trackId);
        return next;
      });
    }
  }

  function toggleMute(trackId: string) {
    setMutedTrackIds((prev) => {
      const next = new Set(prev);
      if (next.has(trackId)) next.delete(trackId);
      else next.add(trackId);
      return next;
    });
  }

  function toggleSolo(trackId: string) {
    setSoloTrackIds((prev) => {
      const next = new Set(prev);
      if (next.has(trackId)) next.delete(trackId);
      else next.add(trackId);
      return next;
    });
  }

  function handleBack() {
    navigateWithGuard(() => router.push(`/songs/${song.id}`));
  }

  function handleDiscard() {
    details.discard();
    stems.discard();
  }

  async function handleSaveAll() {
    setIsSaving(true);
    try {
      if (!(await details.saveDetails())) return;
      await stems.save();
      await details.saveNotes();
      toast.success("All changes saved!");
    } catch (err) {
      console.error(err);
      toast.error("Save failed: " + String(err));
    } finally {
      setIsSaving(false);
      // Earlier steps may have committed even if a later upload/save failed.
      onRefresh();
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-border pb-5">
        <Button
          variant="ghost"
          onClick={handleBack}
          title="Back to song details"
          aria-label="Back to song details"
          className="text-muted-foreground hover:text-foreground hover:bg-card rounded-xl w-10 h-10 p-0 border border-transparent hover:border-border"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-heading font-bold text-foreground">Edit Original</h2>
          <p className="text-xs text-muted-foreground mt-0.5 truncate">
            {song.title} by {song.artist}
          </p>
        </div>
      </div>

      <SongDetailsCard song={song} details={details} tuningRoles={tuningRoles} />

      {/* Notes Scratchpad */}
      <Card className="border-border bg-card/40 rounded-2xl">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
            <FileText className="w-4 h-4 text-muted-foreground" /> Notes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            value={details.notes}
            onChange={(e) => details.setNotes(e.target.value)}
            placeholder="Jot down arrangement ideas, key changes, section notes..."
            className="min-h-[100px] resize-y"
          />
        </CardContent>
      </Card>

      <StemsCard
        stems={activeStems}
        onAdd={() => setUploadDialogOpen(true)}
        onDelete={handleStemDelete}
        onLabelChange={stems.setStemLabel}
        onRoleChange={stems.setStemRole}
      />

      <ArrangeCard
        stems={activeStems}
        player={player}
        mutedTrackIds={mutedTrackIds}
        soloTrackIds={soloTrackIds}
        onToggleMute={toggleMute}
        onToggleSolo={toggleSolo}
        onMove={stems.moveStem}
        onTrackMetadata={stems.setProbedDuration}
        getStreamUrl={stems.getStreamUrl}
      />

      <UploadTrackDialog
        isOpen={uploadDialogOpen}
        onClose={() => setUploadDialogOpen(false)}
        onUploaded={stems.addPendingStem}
        defaultRole={preferredInstrument}
      />
    </div>
  );
}
