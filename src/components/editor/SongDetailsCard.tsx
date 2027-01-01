"use client";

import type { Dispatch, SetStateAction } from "react";
import { Music } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { useSongDetailsDraft } from "@/hooks/useSongDetailsDraft";
import { ROLE_COLORS, ROLE_LABEL } from "@/lib/constants";
import { normalizeTuning } from "@/lib/tunings";
import { cn } from "@/lib/utils";
import type { Song } from "@/types/models";
import { CoverArtFields } from "./CoverArtFields";

type TunedRole = "Guitar" | "Bass";

function TuningFields({
  roles,
  tunings,
  setTunings,
  savedTunings,
}: {
  roles: TunedRole[];
  tunings: Record<string, string>;
  setTunings: Dispatch<SetStateAction<Record<string, string>>>;
  savedTunings: Song["tunings"];
}) {
  if (roles.length === 0) return null;
  return (
    <div className="space-y-2 pt-2 border-t border-border">
      <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
        Instrument Tunings
      </span>
      <div className="flex flex-wrap gap-3">
        {roles.map((role) => (
          <div key={role} className="flex items-center gap-2">
            <span className={cn("text-[11px] font-bold text-white px-2 py-1 rounded-lg", ROLE_COLORS[role])}>
              {ROLE_LABEL[role]}
            </span>
            <Input
              aria-label={`${ROLE_LABEL[role]} tuning`}
              value={tunings[role] ?? ""}
              onChange={(e) =>
                setTunings((prev) => {
                  const next = { ...prev };
                  if (e.target.value) next[role] = e.target.value;
                  else delete next[role];
                  return next;
                })
              }
              onBlur={(e) => {
                const val = e.target.value.trim();
                if (!val) return;
                const normalized = normalizeTuning(val);
                if (normalized) {
                  setTunings((prev) => {
                    const next = { ...prev };
                    next[role] = normalized;
                    return next;
                  });
                } else {
                  // Invalid — revert to previous or clear
                  setTunings((prev) => {
                    const next = { ...prev };
                    if (savedTunings?.[role]) next[role] = savedTunings[role];
                    else delete next[role];
                    return next;
                  });
                  toast.error("Invalid tuning notes. Use dash-separated notes like E-A-D-G-B-E");
                }
              }}
              placeholder="e.g. E-A-D-G-B-E"
              className="bg-background border-border text-foreground font-mono text-xs rounded-lg w-32 h-8"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Title, artist, cover art and tunings of an original song. */
export function SongDetailsCard({
  song,
  details,
  tuningRoles,
}: {
  song: Song;
  details: ReturnType<typeof useSongDetailsDraft>;
  /** Roles with a stem that has a tuning. */
  tuningRoles: TunedRole[];
}) {
  return (
    <Card className="border-border bg-card/40 rounded-2xl">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
          <Music className="w-4 h-4 text-muted-foreground" /> Song Details
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-4">
          {/* Cover art */}
          <CoverArtFields
            preview={details.coverArtPreview}
            onSelect={details.selectCoverArt}
            onRemove={details.removeCoverArt}
          />

          {/* Title + Artist */}
          <div className="flex-1 space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="originalTitle" className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                Song Title
              </Label>
              <Input
                id="originalTitle"
                value={details.title}
                onChange={(e) => details.setTitle(e.target.value)}
                className="bg-background border-border text-foreground rounded-xl"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="originalArtist" className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                Artist / Band Name
              </Label>
              <Input
                id="originalArtist"
                value={details.artist}
                onChange={(e) => details.setArtist(e.target.value)}
                className="bg-background border-border text-foreground rounded-xl"
              />
            </div>
          </div>
        </div>

        <TuningFields
          roles={tuningRoles}
          tunings={details.tunings}
          setTunings={details.setTunings}
          savedTunings={song.tunings}
        />
      </CardContent>
    </Card>
  );
}
