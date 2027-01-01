"use client";

import { ExternalLink, Info, Music } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn, getAlternativeLinks } from "@/lib/utils";
import type { Track } from "@/types/models";

/** The "Other Instruments" tab: pick an instrument and open its tab. */
export function OtherInstruments({
  tracks,
  selectedTrackId,
  onSelect,
}: {
  tracks: Track[];
  selectedTrackId: string;
  onSelect: (trackId: string) => void;
}) {
  const currentTrack = tracks.find((t) => t.id === selectedTrackId) || tracks[0];
  const links = getAlternativeLinks(currentTrack.tabLink);

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
      <div className="md:col-span-1 space-y-2">
        <span className="text-[11px] text-muted-foreground uppercase tracking-wider font-bold block mb-1">
          Select Instrument
        </span>
        <div className="flex md:flex-col overflow-x-auto gap-2 pb-2 md:pb-0 scrollbar-none">
          {tracks.map((track) => {
            const isSelected = track.id === currentTrack.id;
            return (
              <Button
                key={track.id}
                variant={isSelected ? "default" : "outline"}
                onClick={() => onSelect(track.id)}
                className={cn(
                  "rounded-xl justify-start text-xs font-bold w-full h-10 px-3 transition-all shrink-0 cursor-pointer",
                  isSelected
                    ? "bg-muted text-foreground border border-dialog-border"
                    : "border-border bg-background/40 text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {track.instrumentName}
              </Button>
            );
          })}
        </div>
      </div>

      <div className="md:col-span-3 space-y-6">
        <div className="bg-background border border-border rounded-2xl p-4 flex items-center justify-between">
          <div className="flex-1">
            <span className="text-[11px] text-muted-foreground uppercase tracking-wider font-bold block">
              Equipment / Role Info
            </span>
            <span className="text-sm font-semibold text-foreground block mt-0.5 leading-relaxed whitespace-normal">
              {currentTrack.details || "Role: Other"}
            </span>
          </div>
          <div className="h-10 w-10 rounded-xl bg-card border border-border flex items-center justify-center flex-shrink-0 ml-2">
            <Info className="w-4 h-4 text-muted-foreground" />
          </div>
        </div>

        <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
          <div>
            <h4 className="font-heading font-bold text-sm text-muted-foreground flex items-center gap-1.5">
              <Music className="w-4 h-4 text-muted-foreground" /> Notation &amp; Sheets
            </h4>
            <p className="text-xs text-muted-foreground mt-1 font-medium">
              Open the interactive sheet music or tab representation.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href={links.tab}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                buttonVariants({ variant: "default", size: "default" }),
                "bg-btn-bg hover:bg-btn-hover border border-dialog-border text-foreground rounded-xl shadow-md flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold transition-all cursor-pointer"
              )}
            >
              <Music className="w-3.5 h-3.5 text-primary" />
              Open Interactive Tab
              <ExternalLink className="w-3 h-3 text-muted-foreground" />
            </a>
          </div>
        </div>

        <div className="bg-background border border-border rounded-2xl p-6 text-center text-muted-foreground">
          <Info className="w-8 h-8 mx-auto mb-2 text-muted-foreground/40" />
          <h5 className="font-semibold text-sm text-foreground">Non-Standard Instrument</h5>
          <p className="text-xs mt-1">
            Backing tracks and video lessons are not automated for non-standard
            instruments. Use the interactive notation tab above.
          </p>
        </div>
      </div>
    </div>
  );
}
