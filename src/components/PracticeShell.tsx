"use client";

import { useEffect, useMemo } from "react";
import { ArrowLeft, Info, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { CoverState } from "@/hooks/useCoverPracticeEngine";
import { useSaveBar } from "@/hooks/use-save-bar";
import { blurActiveIframe, useIframeFocusGuard } from "@/hooks/useIframeFocusGuard";
import { usePracticeControls } from "@/hooks/usePracticeControls";
import { usePracticeKeyboard } from "@/hooks/usePracticeKeyboard";
import { useSkipOverlay } from "@/hooks/useSkipOverlay";
import { SEEK_STEP_S, type Role } from "@/lib/constants";
import type { PlaybackEngine } from "@/lib/media-controller";
import { usePlayerStore } from "@/stores/player-store";
import { resolveMarkers, type CustomTrack, type ProgressMap, type Song } from "@/types/models";
import { CustomPlaybackHUD } from "./CustomPlaybackHUD";
import { FeedSwitch } from "./practice/FeedSwitch";
import { InstrumentTabsCard } from "./practice/InstrumentTabsCard";
import { NotationLinksCard } from "./practice/NotationLinksCard";
import { OffsetField } from "./practice/OffsetField";
import { PracticeMarkers } from "./practice/PracticeMarkers";
import { SkipIndicator } from "./practice/SkipIndicator";
import { StemListCard } from "./practice/StemListCard";
import { PracticeLogCard } from "./PracticeLogCard";
import { PrivateIndicator } from "./PrivateIndicator";
import { VolumeSpeedControls } from "./VolumeSpeedControls";

interface PracticeShellProps {
  song: Song;
  progressMap: ProgressMap;
  onExit: () => void;
  onRefresh: () => void;
  engine: PlaybackEngine;
  capabilities: { canToggle: boolean; hasOffsets: boolean };
  initialVolume?: number;
  initialSpeed?: number;
  /** Player surface JSX (slots for covers, video-preview for originals). */
  mediaSurface?: React.ReactNode;
  /** Cover-only: video toggle */
  onToggleVideo?: () => void;
  /** Cover-specific: offsets, instrument selection */
  coverState?: CoverState;
  /** When true, renders CustomPlaybackHUD over the media surface */
  hasMedia?: boolean;
  /** Passed to CustomPlaybackHUD to hide center button for YouTube embeds */
  youTubeMode?: boolean;
  /** Original-specific: role selector + stems list */
  activeRole?: Role;
  onActiveRoleChange?: (role: Role) => void;
  availableRoles?: Role[];
  stemTracks?: CustomTrack[];
  mutedTrackIds?: Set<string>;
}

export function PracticeShell({
  song,
  progressMap,
  onExit,
  onRefresh,
  engine,
  capabilities,
  mediaSurface,
  onToggleVideo,
  coverState,
  hasMedia,
  youTubeMode = false,
  activeRole,
  onActiveRoleChange,
  availableRoles,
  stemTracks,
  mutedTrackIds,
  initialVolume = 100,
  initialSpeed = 1.0,
}: PracticeShellProps) {
  // Song-time offset of the ACTIVE slot (saved values — what the engines use).
  const displayOffset = coverState?.displayOffset ?? 0;

  // Shared volume/speed/markers (identical across cover and original).
  // Markers are per-instrument: covers key by roleGroup id, originals by role.
  const markerKey = coverState ? coverState.activeTrackId : (activeRole ?? "");
  const savedMarkers = useMemo(
    () => resolveMarkers(progressMap[song.id], markerKey),
    [progressMap, song.id, markerKey]
  );

  const practiceControls = usePracticeControls({
    songId: song.id,
    markerKey,
    initialVolume,
    initialSpeed,
    initialMarkers: savedMarkers,
    getCurrentTime: () => engine.getCurrentTime() - displayOffset,
    onRefresh,
  });
  const { volume, setVolume, speed, setSpeed, markers, handleSaveCurrentTimeAsMarker, handleDeleteMarker } = practiceControls;

  useSaveBar(
    "sync-offsets",
    coverState
      ? {
          label: "Sync offsets",
          isDirty: coverState.hasUnsavedOffsets,
          isSaving: coverState.isSavingOffsets,
          onSave: coverState.handleSaveOffsets,
          onRevert: coverState.revertOffsets,
        }
      : null
  );

  // Skip overlay
  const { skipOverlay, triggerSkipOverlay } = useSkipOverlay();

  // Keyboard shortcuts
  const hasBothVideos = coverState?.hasBothVideos ?? false;
  usePracticeKeyboard({
    onSwitch: capabilities.canToggle && hasBothVideos ? onToggleVideo : undefined,
    onPlayPause: () => {
      engine.playPause();
    },
    onSeekBackward: () => {
      engine.seekBy(-SEEK_STEP_S);
      triggerSkipOverlay("back");
    },
    onSeekForward: () => {
      engine.seekBy(SEEK_STEP_S);
      triggerSkipOverlay("forward");
    },
    onMarkerJump: (index) => {
      if (index < markers.length) engine.seekTo(markers[index] + displayOffset);
    },
    onJumpToStart: () => engine.seekTo(displayOffset),
  });

  // Focus guard (safe to call unconditionally — checks for iframe presence)
  useIframeFocusGuard();

  // Reset store on unmount only (mount-side reset would wipe markers that
  // usePracticeControls just hydrated).
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const reset = usePlayerStore((s) => s.reset);
  useEffect(() => () => reset(), [reset]);

  const prog = progressMap[song.id];

  const isVocals = coverState?.isVocals ?? false;
  const activeRoleGroup = coverState?.activeRoleGroup;

  return (
    <div className="fixed inset-0 z-50 h-dvh flex flex-col bg-background text-foreground overflow-hidden">
      <header className="flex flex-col gap-3 min-[400px]:flex-row min-[400px]:flex-wrap min-[400px]:items-center md:flex-nowrap md:flex-row md:items-center border-b border-border px-4 md:px-6 py-4 mb-6 bg-card/10 flex-shrink-0">
        <Button
          variant="ghost"
          onClick={onExit}
          className="order-1 self-start min-[400px]:self-auto text-muted-foreground hover:text-foreground rounded-xl border border-border bg-card/40 h-10 px-3 flex items-center gap-1.5 flex-shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          Exit Practice Mode
        </Button>

        <div className="order-3 min-[400px]:basis-full md:order-2 md:basis-auto md:mr-auto min-w-0">
          <h1 className="text-sm font-bold text-foreground truncate sm:max-w-xs">
            {song.title}
          </h1>
          <p className="text-xs text-muted-foreground truncate">{song.artist}</p>
        </div>

        <div className="order-2 self-end min-[400px]:self-auto min-[400px]:ml-auto md:ml-0 md:order-3 flex items-center flex-shrink-0">
          <PrivateIndicator
            text="Settings synced only for you"
            tooltip="All settings, offsets, and markers in Practice Mode are private to your account."
          />
        </div>
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 px-4 md:px-6 pt-2 overflow-y-auto min-h-0">
        {/* Left: player + controls */}
        <div className="lg:col-span-8 flex flex-col space-y-4">
          <div
            className="relative aspect-video w-full rounded-2xl overflow-hidden border border-border bg-black shadow-2xl flex flex-col items-center justify-center"
            onMouseLeave={blurActiveIframe}
          >
            {mediaSurface}

            {(hasMedia || engine.isPlaying) && (
              <CustomPlaybackHUD
                engine={engine}
                isPlaying={isPlaying}
                canToggle={capabilities.canToggle}
                onToggle={onToggleVideo}
                activeVideoLabel={coverState?.activeVideo}
                youTubeMode={youTubeMode}
              />
            )}

            <SkipIndicator skipOverlay={skipOverlay} />
          </div>

          {/* Controls card */}
          <Card className="border-border bg-card/40 rounded-xl shadow-lg overflow-hidden">
            <div className="p-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 divide-y md:divide-y-0 md:divide-x divide-border">
                {/* Col 1: playback */}
                <div className="space-y-2.5 pb-3 md:pb-0 md:pr-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-heading font-bold text-muted-foreground uppercase tracking-wider block">
                      Playback settings
                    </span>
                    {hasBothVideos && (
                      <span className="text-[11px] text-accent-text flex items-center gap-1 font-semibold bg-primary/10 border border-ring/40 px-2 py-0.5 rounded">
                        <Info className="w-3 h-3" />
                        Auto-Sync Active
                      </span>
                    )}
                  </div>

                  {capabilities.canToggle && hasBothVideos && onToggleVideo ? (
                    <FeedSwitch
                      activeVideo={coverState?.activeVideo}
                      isVocals={isVocals}
                      onToggle={onToggleVideo}
                    />
                  ) : capabilities.canToggle && !hasBothVideos ? (
                    <p className="text-[11px] text-muted-foreground">
                      Dual feeds not configured for this instrument.
                    </p>
                  ) : null}

                  <VolumeSpeedControls
                    volume={volume}
                    onVolumeChange={setVolume}
                    speed={speed}
                    onSpeedChange={setSpeed}
                  />
                </div>

                {/* Col 2: markers */}
                <PracticeMarkers
                  markers={markers}
                  displayOffset={displayOffset}
                  onSave={handleSaveCurrentTimeAsMarker}
                  onDelete={handleDeleteMarker}
                  onSeek={(time) => engine.seekTo(time)}
                />

                {/* Col 3: offsets — only when hasOffsets */}
                {capabilities.hasOffsets && coverState && (
                  <div className="space-y-2.5 pt-3 md:pt-0 md:pl-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-heading font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                        <Settings className="w-3.5 h-3.5 text-accent-text" />
                        Start Sync Offsets
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      <OffsetField
                        id="backingOffsetField"
                        label={isVocals ? "Instrumental" : "Backing Track"}
                        value={coverState.backingOffset}
                        onChange={coverState.setBackingOffset}
                        onCapture={() => coverState.setBackingOffset(coverState.getActiveCurrentTime().toFixed(1))}
                      />
                      <OffsetField
                        id="tabOffsetField"
                        label={isVocals ? "Vocal ref" : "Tab Video"}
                        value={coverState.tabOffset}
                        onChange={coverState.setTabOffset}
                        onCapture={() => coverState.setTabOffset(coverState.getActiveCurrentTime().toFixed(1))}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </Card>
        </div>

        {/* Right: instrument/role selection + notation/timeline + log */}
        <div className="lg:col-span-4 flex flex-col space-y-6">
          {coverState ? (
            <>
              <InstrumentTabsCard
                value={coverState.activeTrackId}
                options={coverState.standardRoleGroups.map((rg) => ({ value: rg.id, label: rg.role }))}
                onChange={(id) => {
                  const rg = coverState.standardRoleGroups.find((g) => g.id === id);
                  if (rg) coverState.onInstrumentChange(rg.role);
                }}
              />
              {activeRoleGroup && activeRoleGroup.tracks.length > 0 && (
                <NotationLinksCard song={song} roleGroup={activeRoleGroup} />
              )}
            </>
          ) : (
            activeRole && (
              <>
                {availableRoles && onActiveRoleChange && (
                  <InstrumentTabsCard
                    value={activeRole}
                    options={availableRoles.map((role) => ({
                      value: role,
                      label: role === "Piano/Keyboard" ? "Keys" : role,
                    }))}
                    onChange={(role) => onActiveRoleChange(role as Role)}
                    hint="Tracks matching your instrument are muted. All others play."
                  />
                )}
                {stemTracks && (
                  <StemListCard
                    song={song}
                    role={activeRole}
                    tracks={stemTracks}
                    mutedTrackIds={mutedTrackIds}
                  />
                )}
              </>
            )
          )}

          <PracticeLogCard
            songId={song.id}
            initialStatus={prog?.status}
            initialNotes={prog?.notes ?? ""}
            initialSpeed={prog?.speed}
            onSaveSuccess={onRefresh}
            className="border-border/60 bg-background/60"
            showPrivateIndicator
          />
        </div>
      </div>
    </div>
  );
}
