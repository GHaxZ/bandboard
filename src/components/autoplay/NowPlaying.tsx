"use client";

import { Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { TuningBadges } from "@/components/TuningBadges";
import { Button } from "@/components/ui/button";
import type { Role } from "@/lib/constants";
import type { Song } from "@/types/models";

/** The current song with its tuning and the previous, play and next buttons. */
export function NowPlaying({
  song,
  index,
  total,
  instrument,
  isPlaying,
  canPlay,
  onPrev,
  onNext,
  onTogglePlay,
}: {
  song: Song;
  index: number;
  total: number;
  instrument: Role;
  isPlaying: boolean;
  canPlay: boolean;
  onPrev: () => void;
  onNext: () => void;
  onTogglePlay: () => void;
}) {
  return (
    <div className="bg-card/40 border border-border rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 flex-shrink-0 shadow-lg">
      <div className="min-w-0">
        <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest block">
          Now Playing (Song {index + 1} of {total})
        </span>
        <h3 className="text-lg font-heading font-bold text-foreground mt-1 truncate">
          {song.title}
        </h3>
        <p className="text-xs text-muted-foreground truncate mt-0.5">
          by {song.artist}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 shrink-0">
        <TuningBadges
          song={song}
          highlightRole={instrument}
          variant="solid"
          className="text-[11px]"
        />

        <div className="flex items-center gap-1.5 border-l border-border pl-3.5">
          <Button
            variant="outline"
            size="icon"
            disabled={index === 0}
            onClick={onPrev}
            className="h-9 w-9 border-border bg-background/40 hover:bg-muted text-muted-foreground hover:text-foreground rounded-lg disabled:opacity-30 flex items-center justify-center cursor-pointer"
            title="Previous Song"
            aria-label="Previous Song"
          >
            <SkipBack className="w-4 h-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={onTogglePlay}
            disabled={!canPlay}
            className="h-9 w-9 border-border bg-background/40 hover:bg-muted text-accent-text hover:text-accent-text-strong rounded-lg flex items-center justify-center cursor-pointer"
            title={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </Button>
          <Button
            variant="outline"
            size="icon"
            disabled={index === total - 1}
            onClick={onNext}
            className="h-9 w-9 border-border bg-background/40 hover:bg-muted text-muted-foreground hover:text-foreground rounded-lg disabled:opacity-30 flex items-center justify-center cursor-pointer"
            title="Next Song"
            aria-label="Next Song"
          >
            <SkipForward className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
