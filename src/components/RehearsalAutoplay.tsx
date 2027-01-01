"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Calendar } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAutoplayEngine } from "@/hooks/useAutoplayEngine";
import { useAutoplaySettings } from "@/hooks/useAutoplaySettings";
import { blurActiveIframe, useIframeFocusGuard } from "@/hooks/useIframeFocusGuard";
import { usePracticeKeyboard } from "@/hooks/usePracticeKeyboard";
import { useSetlistMedia, useSetlistQueue } from "@/hooks/useSetlistMedia";
import { useSkipOverlay } from "@/hooks/useSkipOverlay";
import { NO_VIDEO_SKIP_MS, SEEK_STEP_S, type Role } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { usePlayerStore } from "@/stores/player-store";
import type { ProgressMap, RehearsalDetails } from "@/types/models";
import { AutoplaySettings } from "./autoplay/AutoplaySettings";
import { NowPlaying } from "./autoplay/NowPlaying";
import {
  CountdownOverlay,
  FinishedOverlay,
  NoVideoOverlay,
  SearchingOverlay,
} from "./autoplay/PlayerOverlays";
import { SetlistQueue } from "./autoplay/SetlistQueue";
import { ClientDate } from "./ClientDate";
import { getCoverArtUrl } from "./CoverArt";
import { CustomPlaybackHUD } from "./CustomPlaybackHUD";
import { SkipIndicator } from "./practice/SkipIndicator";
import { PrivateIndicator } from "./PrivateIndicator";
import { YouTubeStatus } from "./YouTubeStatus";

interface RehearsalAutoplayProps {
  rehearsal: RehearsalDetails;
  onExit: () => void;
  preferredInstrument: Role;
  progressMap: ProgressMap;
}

export function RehearsalAutoplay({
  rehearsal,
  onExit,
  preferredInstrument,
  progressMap,
}: RehearsalAutoplayProps) {
  const { queue, updateSong } = useSetlistQueue(rehearsal);

  // Store-backed state
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const playbackId = usePlayerStore((s) => s.playbackId);
  const countdownId = usePlayerStore((s) => s.countdownId);
  const setCurrentIndex = usePlayerStore((s) => s.setCurrentIndex);
  const sessionStarted = usePlayerStore((s) => s.sessionStarted);
  const finished = usePlayerStore((s) => s.finished);
  const completeCurrentSong = usePlayerStore((s) => s.completeCurrentSong);
  const restart = usePlayerStore((s) => s.restart);
  const countdown = usePlayerStore((s) => s.countdown);
  const countdownPaused = usePlayerStore((s) => s.countdownPaused);
  const transitionTimeout = usePlayerStore((s) => s.transitionTimeout);
  const autoplayEnabled = usePlayerStore((s) => s.autoplayEnabled);
  const tickCountdown = usePlayerStore((s) => s.tickCountdown);
  const pauseCountdown = usePlayerStore((s) => s.pauseCountdown);
  const skipCountdown = usePlayerStore((s) => s.skipCountdown);
  const skipReason = usePlayerStore((s) => s.skipReason);
  const triggerNoVideo = usePlayerStore((s) => s.triggerNoVideo);
  const clearSkipReason = usePlayerStore((s) => s.clearSkipReason);
  const reset = usePlayerStore((s) => s.reset);
  const isPlaying = usePlayerStore((s) => s.isPlaying);

  const [instrumentPreference, setInstrumentPreference] = useState<Role>(preferredInstrument);
  const { changeAutoplayEnabled, changeTransitionTimeout } = useAutoplaySettings(queue.length);
  const { skipOverlay, triggerSkipOverlay } = useSkipOverlay();

  // Countdown ticker
  useEffect(() => {
    if (countdown === null || countdownPaused) return;
    if (countdown <= 0) {
      skipCountdown(queue.length, countdownId);
      return;
    }
    const t = setTimeout(() => tickCountdown(countdownId), 1000);
    return () => clearTimeout(t);
  }, [countdown, countdownPaused, countdownId, queue.length, skipCountdown, tickCountdown]);

  const currentSong = queue[currentIndex]?.song;
  const { backingMedia, isMediaSearching, lazyLoadingText } = useSetlistMedia(
    currentSong,
    instrumentPreference,
    progressMap,
    updateSong
  );
  const customTrack = backingMedia.kind === 'custom-file'
    ? currentSong?.customTracks?.find((t) => t.id === backingMedia.customTrackId)
    : undefined;
  const coverArtUrl = currentSong ? getCoverArtUrl(currentSong) : null;
  const upcomingSong = !sessionStarted ? currentSong : queue[currentIndex + 1]?.song;

  // No-video path: 4s timer then advance
  useEffect(() => {
    if (!sessionStarted || finished || countdown !== null) return;
    if (isMediaSearching) return; // don't force-skip while searching for media
    if (backingMedia.kind !== "none" || skipReason !== "no_video") return;
    const t = setTimeout(() => {
      if (usePlayerStore.getState().skipReason === "no_video") {
        completeCurrentSong(queue.length, playbackId);
      }
    }, NO_VIDEO_SKIP_MS);
    return () => clearTimeout(t);
  }, [sessionStarted, finished, countdown, backingMedia.kind, skipReason, playbackId, queue.length, isMediaSearching, completeCurrentSong]);

  // Detect no-video on song change once session started. skipReason is a dep:
  // when the countdown advances to the next (also media-less) song it resets
  // skipReason to null without changing backingMedia.kind — without this dep
  // the re-trigger never fires and the session stalls on the overlay.
  useEffect(() => {
    if (!sessionStarted || finished) return;
    if (backingMedia.kind === "none" && skipReason === null && !isMediaSearching) {
      triggerNoVideo();
    } else if ((backingMedia.kind !== "none" || isMediaSearching) && skipReason === "no_video") {
      clearSkipReason();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backingMedia.kind, sessionStarted, finished, playbackId, skipReason, isMediaSearching]);

  const onEnded = () => {
    completeCurrentSong(queue.length, playbackId);
  };

  const { playPause, seekBy, seekTo: autoplaySeekTo, getCurrentTime: autoplayGetCurrentTime, getDuration: autoplayGetDuration, renderMedia } = useAutoplayEngine({
    media: backingMedia,
    customTrack,
    sessionStarted: sessionStarted && !finished,
    playbackId,
    onEnded,
    coverArtUrl,
  });

  // Keyboard
  usePracticeKeyboard({
    onSwitch: () => {
      void changeAutoplayEnabled(!usePlayerStore.getState().autoplayEnabled);
    },
    onPlayPause: playPause,
    onSeekBackward: () => {
      seekBy(-SEEK_STEP_S);
      triggerSkipOverlay("back");
    },
    onSeekForward: () => {
      seekBy(SEEK_STEP_S);
      triggerSkipOverlay("forward");
    },
    onJumpToStart: () => {
      const off =
        backingMedia.kind === "youtube" || backingMedia.kind === "custom-file"
          ? backingMedia.offset
          : 0;
      autoplaySeekTo(off);
    },
  });

  useIframeFocusGuard();

  // Reset store on unmount
  useEffect(() => () => reset(), [reset]);

  const handlePrevSong = () => currentIndex > 0 && setCurrentIndex(currentIndex - 1);
  const handleNextSong = () => currentIndex < queue.length - 1 && setCurrentIndex(currentIndex + 1);

  const handleInstrumentChange = (role: string) => {
    setInstrumentPreference(role as Role);
    toast.success(`Prioritizing ${role} backing tracks`);
  };

  return (
    <div className="min-h-dvh lg:h-dvh lg:overflow-hidden bg-background text-foreground flex flex-col">
      <header className="flex flex-col gap-3 min-[400px]:flex-row min-[400px]:flex-wrap min-[400px]:items-center border-b border-border bg-card/40 px-4 md:px-6 py-4 flex-shrink-0 w-full">
        <div className="flex items-center gap-3 min-w-0">
          <Button
            variant="ghost"
            onClick={onExit}
            className="text-muted-foreground hover:text-foreground rounded-xl border border-border bg-card/40 h-10 px-3 flex items-center gap-1.5 flex-shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            Exit Practice Mode
          </Button>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-foreground truncate">{rehearsal.title}</h2>
            <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
              <Calendar className="w-3.5 h-3.5" />
              <span>
                <ClientDate ms={rehearsal.date} variant="date" />
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center flex-shrink-0 self-start min-[400px]:self-auto min-[400px]:ml-auto">
          <PrivateIndicator
            text="Settings synced only for you"
            tooltip="All settings, offsets, markers, and autoplay preferences are private to your account."
          />
        </div>
      </header>

      <div className="flex flex-col lg:flex-row lg:flex-1 lg:min-h-0">
        {/* Player */}
        <div className="flex flex-col bg-background/60 lg:flex-1 lg:min-w-0 lg:min-h-0 lg:overflow-y-auto">
          <div className="w-full max-w-4xl mx-auto flex flex-col gap-4 py-6 px-4">
            <div
              className={cn(
                "w-full aspect-video bg-black border border-border rounded-2xl overflow-hidden relative shadow-2xl shadow-black/90 flex-shrink-0",
                // 16:9 is too short for the overlays' buttons on a phone.
                (countdown !== null || finished || backingMedia.kind === "none") && "min-h-80 sm:min-h-0"
              )}
              onMouseLeave={blurActiveIframe}
            >
              <div
                id="autoplay-player-div"
                className={cn(
                  "w-full h-full aspect-video",
                  backingMedia.kind !== "youtube" || !sessionStarted ? "hidden" : ""
                )}
              />

              {renderMedia}

              {/* Custom HUD for all media types */}
              {sessionStarted && (
                <CustomPlaybackHUD
                  engine={{
                    playPause,
                    seekBy,
                    seekTo: autoplaySeekTo,
                    getCurrentTime: autoplayGetCurrentTime,
                    get duration() { return autoplayGetDuration(); },
                    get isPlaying() { return usePlayerStore.getState().isPlaying; },
                  }}
                  isPlaying={isPlaying}
                />
              )}

              {backingMedia.kind === "youtube" && sessionStarted && (
                <div
                  className="absolute left-[44px] bottom-0 w-[48px] h-[36px] z-10 bg-transparent cursor-default"
                  title="Volume controlled via sidebar settings"
                />
              )}

              {backingMedia.kind === "youtube" && sessionStarted && <YouTubeStatus />}

              <SkipIndicator skipOverlay={skipOverlay} />

              {countdown !== null && upcomingSong && !finished && (
                <CountdownOverlay
                  song={upcomingSong}
                  seconds={countdown}
                  totalSeconds={transitionTimeout}
                  paused={countdownPaused}
                  isFirst={!sessionStarted}
                  onTogglePause={() => pauseCountdown(!countdownPaused)}
                  onSkip={() => skipCountdown(queue.length, countdownId)}
                />
              )}

              {backingMedia.kind === "none" && countdown === null && !finished && currentSong && sessionStarted && (
                isMediaSearching ? (
                  <SearchingOverlay text={lazyLoadingText} />
                ) : (
                  <NoVideoOverlay
                    songTitle={currentSong.title}
                    autoplayEnabled={autoplayEnabled}
                    onSkip={handleNextSong}
                  />
                )
              )}

              {finished && <FinishedOverlay onRestart={() => restart()} onExit={onExit} />}
            </div>

            {currentSong && (
              <NowPlaying
                song={currentSong}
                index={currentIndex}
                total={queue.length}
                instrument={instrumentPreference}
                isPlaying={isPlaying}
                canPlay={backingMedia.kind !== "none" && sessionStarted && !finished}
                onPrev={handlePrevSong}
                onNext={handleNextSong}
                onTogglePlay={() => playPause()}
              />
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="w-full border-t border-border bg-card/10 flex flex-col lg:w-96 lg:flex-shrink-0 lg:border-t-0 lg:border-l">
          <AutoplaySettings
            instrument={instrumentPreference}
            onInstrumentChange={handleInstrumentChange}
            onAutoplayEnabledChange={changeAutoplayEnabled}
            onTransitionTimeoutChange={changeTransitionTimeout}
          />
          <SetlistQueue
            queue={queue}
            currentIndex={currentIndex}
            instrument={instrumentPreference}
            onSelect={setCurrentIndex}
          />
        </div>
      </div>
    </div>
  );
}
