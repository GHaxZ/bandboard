"use client";

import { Music, VolumeX } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Role } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { CustomTrack, Song } from "@/types/models";

/** The stems of the chosen instrument of an original song. */
export function StemListCard({
  song,
  role,
  tracks,
  mutedTrackIds,
}: {
  song: Song;
  role: Role;
  tracks: CustomTrack[];
  mutedTrackIds?: Set<string>;
}) {
  const stems = tracks.filter((t) => t.role === role);
  return (
    <Card className="border-border bg-card/40 rounded-2xl shadow-lg">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
          <Music className="w-4 h-4 text-muted-foreground" />
          Stems ({role === "Piano/Keyboard" ? "Keys" : role})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {stems.length === 0 ? (
          <p className="text-[11px] text-muted-foreground">No stems for this instrument.</p>
        ) : (
          stems.map((track) => {
            const isMuted = mutedTrackIds?.has(track.id) ?? false;
            const tuning = song.tunings?.[track.role];
            return (
              <div
                key={track.id}
                className="space-y-2 border-b border-border/60 pb-3 last:border-0 last:pb-0"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className={cn("font-bold truncate", isMuted ? "text-muted-foreground" : "text-foreground/90")}>
                    {track.label}
                    {isMuted && <VolumeX className="inline-block w-3 h-3 ml-1.5 text-muted-foreground align-middle" />}
                  </span>
                  {tuning && (
                    <Badge className="bg-background/60 border border-border text-[11px] font-mono text-muted-foreground">
                      {tuning}
                    </Badge>
                  )}
                </div>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
