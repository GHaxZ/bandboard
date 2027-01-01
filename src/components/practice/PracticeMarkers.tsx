"use client";

import { Bookmark, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Saved times of the song, to jump to with a click or a number key. */
export function PracticeMarkers({
  markers,
  displayOffset,
  onSave,
  onDelete,
  onSeek,
}: {
  /** Song times, without the offset of the active feed. */
  markers: number[];
  displayOffset: number;
  onSave: () => void;
  onDelete: (index: number) => void;
  onSeek: (time: number) => void;
}) {
  return (
    <div className="space-y-2.5 pt-3 pb-3 md:pt-0 md:pb-0 md:px-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-heading font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
          <Bookmark className="w-3.5 h-3.5 text-accent-text" />
          Practice Markers
        </span>
      </div>

      <Button
        onClick={onSave}
        className="w-full bg-accent-soft hover:bg-accent-strong border border-ring/40 text-accent-text text-[11px] font-bold py-1.5 h-8 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <Bookmark className="w-3 h-3 fill-current" />
        Save Current Time
      </Button>

      <div className="flex flex-wrap gap-1.5 max-h-[110px] overflow-y-auto pr-1 scrollbar-thin">
        {/* Static start-of-song chip — hotkey 0, not deletable */}
        <div className="flex items-center bg-background/60 border border-border rounded-lg overflow-hidden h-9">
          <button
            onClick={() => onSeek(displayOffset)}
            className="text-[11px] font-bold text-accent-text hover:text-foreground px-2 h-full hover:bg-primary/10 transition-all cursor-pointer border-0 flex items-center"
            title="Jump to beginning (hotkey 0)"
          >
            <kbd className="bg-card px-1 py-0.2 rounded border border-border font-mono text-[11px] text-accent-text mr-1.5">
              0
            </kbd>
            {displayOffset.toFixed(1)}s
          </button>
        </div>
        {markers.map((time, idx) => (
          <div
            key={idx}
            className="flex items-center bg-background/60 border border-border rounded-lg overflow-hidden h-9"
          >
            <button
              onClick={() => onSeek(time + displayOffset)}
              className="text-[11px] font-bold text-accent-text hover:text-foreground px-2 h-full hover:bg-primary/10 transition-all cursor-pointer border-0 flex items-center"
              title={`Jump to marker ${idx + 1}`}
            >
              <kbd className="bg-card px-1 py-0.2 rounded border border-border font-mono text-[11px] text-accent-text mr-1.5">
                {idx + 1}
              </kbd>
              {(time + displayOffset).toFixed(1)}s
            </button>
            <button
              onClick={() => onDelete(idx)}
              className="text-muted-foreground hover:text-destructive px-2 h-full hover:bg-destructive/10 border-l border-border transition-all cursor-pointer flex items-center"
              title="Delete marker"
              aria-label="Delete marker"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
