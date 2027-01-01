"use client";

import type { ReactNode } from "react";
import { ExternalLink, FileText, Music } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn, getAlternativeLinks } from "@/lib/utils";
import type { RoleGroup, Song } from "@/types/models";

function PillLink({
  href,
  className,
  children,
}: {
  href: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        buttonVariants({ variant: "default", size: "sm" }),
        className,
        "rounded-xl flex items-center gap-1.5 text-[11px] font-bold py-1.5 px-3 transition-all cursor-pointer"
      )}
    >
      {children}
      <ExternalLink className="w-3 h-3 text-muted-foreground" />
    </a>
  );
}

/** Tab, sheet, chords and lyrics links for the chosen instrument of a cover. */
export function NotationLinksCard({ song, roleGroup }: { song: Song; roleGroup: RoleGroup }) {
  return (
    <Card className="border-border bg-card/40 rounded-2xl shadow-lg">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
          <Music className="w-4 h-4 text-muted-foreground" />
          Notation Links ({roleGroup.role})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {roleGroup.tracks.map((track) => {
          const hasSongsterr = track.tabLink && track.tabLink.includes("-tab-s");
          const links = getAlternativeLinks(track.tabLink);
          return (
            <div
              key={track.id}
              className="space-y-2 border-b border-border/60 pb-3 last:border-0 last:pb-0"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-foreground/90">{track.instrumentName}</span>
                {track.tuning && (
                  <Badge className="bg-background/60 border border-border text-[11px] font-mono text-muted-foreground">
                    {track.tuning}
                  </Badge>
                )}
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <PillLink href={links.tab} className="bg-btn-bg hover:bg-btn-hover border border-dialog-border text-foreground">
                  Interactive Tab
                </PillLink>
                {hasSongsterr && (
                  <>
                    <PillLink href={links.sheet} className="bg-accent-soft hover:bg-accent-strong border border-ring/40 text-foreground">
                      Sheets
                    </PillLink>
                    <PillLink href={links.chords} className="bg-success/10 hover:bg-success/20 border border-success/40 text-foreground">
                      Chords
                    </PillLink>
                  </>
                )}
                {roleGroup.role === "Vocals" && song.lyricsUrl && (
                  <PillLink href={song.lyricsUrl} className="bg-role-drums/10 hover:bg-role-drums/20 border-role-drums/40 text-foreground">
                    <FileText className="w-3.5 h-3.5 text-role-drums" />
                    Lyrics
                  </PillLink>
                )}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
