"use client";

import { CheckCircle2, Clock, Music } from "lucide-react";
import { getCoverArtUrl } from "@/components/CoverArt";
import { TuningBadges } from "@/components/TuningBadges";
import type { Role } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { RehearsalDetails } from "@/types/models";

/** The songs of the setlist, to jump to any of them. */
export function SetlistQueue({
  queue,
  currentIndex,
  instrument,
  onSelect,
}: {
  queue: RehearsalDetails["rehearsalSongs"];
  currentIndex: number;
  instrument: Role;
  onSelect: (index: number) => void;
}) {
  return (
    <>
      <div className="p-4 border-b border-border flex-shrink-0 flex items-center justify-between bg-card/10">
        <h3 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
          <Clock className="w-4 h-4 text-muted-foreground" />
          Setlist Queue
        </h3>
        <span className="text-[11px] font-bold text-muted-foreground bg-background border border-border px-2 py-0.5 rounded-md">
          {queue.length} songs
        </span>
      </div>

      <div className="p-3 space-y-2.5 lg:flex-1 lg:min-h-0 lg:overflow-y-auto scrollbar-thin">
        {queue.map((rs, index) => {
          const isSongActive = index === currentIndex;
          const isSongCompleted = index < currentIndex;
          const isSongNext = index === currentIndex + 1;
          return (
            <button
              type="button"
              key={rs.songId}
              onClick={() => onSelect(index)}
              className={cn(
                "w-full text-left flex flex-col p-3 rounded-xl border transition-all duration-200 cursor-pointer select-none gap-2",
                isSongActive
                  ? "bg-muted border-ring/45 shadow-md shadow-black/20"
                  : isSongCompleted
                    ? "bg-background/20 border-border/60 opacity-60 hover:opacity-90 hover:border-ring/30"
                    : "bg-background/40 border-border/80 hover:bg-card/40 hover:border-ring/30"
              )}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0 pr-2">
                  <span className="text-xs font-mono font-bold text-muted-foreground w-5 text-right flex-shrink-0">
                    {index + 1}.
                  </span>
                  {(() => {
                    const art = getCoverArtUrl(rs.song);
                    return art ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={art} alt="" className="w-8 h-8 rounded-lg object-cover border border-border flex-shrink-0" />
                    ) : (
                      <div className="w-8 h-8 rounded-lg bg-card border border-border flex items-center justify-center flex-shrink-0">
                        <Music className="w-3.5 h-3.5 text-muted-foreground" />
                      </div>
                    );
                  })()}
                  <div className="min-w-0 flex-grow">
                    <span
                      className={cn(
                        "block text-xs font-bold truncate",
                        isSongActive ? "text-foreground" : "text-foreground/90"
                      )}
                    >
                      {rs.song.title}
                    </span>
                    <span className="block text-[11px] text-muted-foreground truncate mt-0.5 font-medium">
                      {rs.song.artist}
                    </span>
                  </div>
                </div>

                <div className="flex items-center flex-shrink-0">
                  {isSongCompleted ? (
                    <CheckCircle2 className="w-4 h-4 text-success" />
                  ) : isSongActive ? (
                    <span className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse shadow-[0_0_8px_var(--primary)]" />
                  ) : isSongNext ? (
                    <Clock className="w-4 h-4 text-muted-foreground" />
                  ) : null}
                </div>
              </div>

              <TuningBadges
                song={rs.song}
                highlightRole={instrument}
                size="xs"
                className="gap-1.5 pl-8 mt-0.5"
              />
            </button>
          );
        })}
      </div>
    </>
  );
}
