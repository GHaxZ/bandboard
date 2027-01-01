"use client";

import { CheckCircle2, Loader2, Music, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Song } from "@/types/models";

/** Ring that counts down to the next song. */
export function CountdownOverlay({
  song,
  seconds,
  totalSeconds,
  paused,
  isFirst,
  onTogglePause,
  onSkip,
}: {
  song: Song;
  seconds: number;
  totalSeconds: number;
  paused: boolean;
  /** True before the first song of the session. */
  isFirst: boolean;
  onTogglePause: () => void;
  onSkip: () => void;
}) {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (seconds / (totalSeconds || 1)) * circumference;

  return (
    <div className="absolute inset-0 z-30 bg-background/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-300">
      <div className="space-y-4 max-w-sm flex flex-col items-center">
        <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">
          {isFirst ? "Starting Rehearsal In" : "Up Next In"}
        </p>
        <div className="relative w-24 h-24 flex items-center justify-center">
          <svg className="w-24 h-24 transform -rotate-90">
            <circle
              cx="48"
              cy="48"
              r={radius}
              className="stroke-muted"
              strokeWidth="5"
              fill="transparent"
            />
            <circle
              cx="48"
              cy="48"
              r={radius}
              className="stroke-primary"
              strokeWidth="5"
              fill="transparent"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <span className="absolute text-2xl font-heading font-bold text-accent-text">{seconds}</span>
        </div>
        <div className="space-y-1.5">
          <h3 className="text-base font-heading font-bold text-foreground leading-snug line-clamp-1">
            {song.title}
          </h3>
          <p className="text-xs text-muted-foreground line-clamp-1">
            by {song.artist}
          </p>
        </div>
        <div className="flex items-center gap-3 pt-2">
          <Button
            size="sm"
            onClick={onTogglePause}
            className="bg-btn-bg hover:bg-btn-hover border border-dialog-border text-foreground rounded-xl text-xs font-bold px-4 h-9 animate-none"
          >
            {paused ? "Resume Autoplay" : "Pause Timer"}
          </Button>
          <Button
            size="sm"
            onClick={onSkip}
            className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl text-xs font-heading font-bold px-4 h-9 animate-none"
          >
            {isFirst ? "Start Now" : "Play Now"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function SearchingOverlay({ text }: { text: string }) {
  return (
    <div className="absolute inset-0 z-20 bg-background/95 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-300">
      <div className="flex flex-col items-center justify-center py-8">
        <Loader2 className="w-8 h-8 animate-spin text-primary mb-2" />
        <p className="text-xs text-muted-foreground">{text}</p>
      </div>
    </div>
  );
}

export function NoVideoOverlay({
  songTitle,
  autoplayEnabled,
  onSkip,
}: {
  songTitle: string;
  autoplayEnabled: boolean;
  onSkip: () => void;
}) {
  return (
    <div className="absolute inset-0 z-20 bg-background/95 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-300">
      <div className="space-y-3 max-w-md flex flex-col items-center">
        <div className="w-12 h-12 rounded-full bg-destructive/10 border border-destructive/40 flex items-center justify-center text-destructive mb-2">
          <Music className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-bold text-destructive">No Backing Track Found</h3>
        <p className="text-xs text-muted-foreground max-w-xs leading-relaxed">
          Could not find a valid backing track or video link for{" "}
          <span className="font-bold text-foreground">&quot;{songTitle}&quot;</span>.{" "}
          {autoplayEnabled ? "Skipping in a few seconds..." : "Select another song from the queue to continue."}
        </p>
        <div className="flex gap-2 pt-2">
          <Button
            onClick={onSkip}
            className="bg-btn-bg hover:bg-btn-hover border border-dialog-border text-xs font-bold rounded-xl h-8 px-3 animate-none"
          >
            Skip Song
          </Button>
        </div>
      </div>
    </div>
  );
}

export function FinishedOverlay({
  onRestart,
  onExit,
}: {
  onRestart: () => void;
  onExit: () => void;
}) {
  return (
    <div className="absolute inset-0 z-30 bg-background/98 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-300">
      <div className="space-y-4 max-w-sm flex flex-col items-center">
        <div className="w-14 h-14 rounded-full bg-success/10 border border-success/40 flex items-center justify-center text-success mb-2">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div className="space-y-1.5">
          <h3 className="text-lg font-heading font-bold text-foreground">Rehearsal Prep Complete!</h3>
          <p className="text-xs text-muted-foreground leading-relaxed">
            You played through all the backing tracks in your setlist sequence.
          </p>
        </div>
        <div className="flex items-center gap-3 pt-3">
          <Button
            onClick={onRestart}
            className="bg-btn-bg hover:bg-btn-hover border border-dialog-border text-foreground rounded-xl text-xs font-bold px-4 h-10 animate-none"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Restart Setlist
          </Button>
          <Button
            onClick={onExit}
            className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl text-xs font-heading font-bold px-4 h-10 animate-none"
          >
            Back to Session
          </Button>
        </div>
      </div>
    </div>
  );
}
