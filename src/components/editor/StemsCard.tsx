"use client";

import { useMemo } from "react";
import { Music, Plus, Trash2 } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { INSTRUMENT_ROLES, ROLE_COLORS, ROLE_LABEL, type Role } from "@/lib/constants";
import { cn, formatTime } from "@/lib/utils";
import type { CustomTrack } from "@/types/models";

interface StemHandlers {
  onDelete: (id: string) => void;
  onLabelChange: (id: string, label: string) => void;
  onRoleChange: (id: string, role: Role) => void;
}

function StemRow({
  track,
  onDelete,
  onLabelChange,
  onRoleChange,
}: { track: CustomTrack } & StemHandlers) {
  return (
    <div className="p-4 bg-background/60 border border-border rounded-xl space-y-2.5">
      {/* Row 1: File */}
      <div className="flex items-center gap-2">
        <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider w-12 flex-shrink-0">
          File
        </span>
        <span className="text-sm text-foreground truncate flex-1 min-w-0">
          {track.fileName}
        </span>
        <span className="text-sm text-foreground font-mono flex-shrink-0">
          {track.duration != null ? formatTime(track.duration) : "--:--"}
        </span>
        <button
          onClick={() => onDelete(track.id)}
          className="w-8 h-8 rounded-lg flex items-center justify-center transition-all border bg-background border-border text-muted-foreground hover:text-destructive hover:bg-destructive/10 hover:border-destructive/30 flex-shrink-0"
          title="Delete stem (applies on Save)"
          aria-label="Delete stem"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Row 2: Name */}
      <div className="flex items-center gap-2">
        <label htmlFor={`stem-name-${track.id}`} className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider w-12 flex-shrink-0">
          Name
        </label>
        <Input
          id={`stem-name-${track.id}`}
          value={track.label}
          onChange={(e) => onLabelChange(track.id, e.target.value)}
          placeholder="Label"
          className="bg-background border-border text-foreground text-sm rounded-lg h-9 flex-1"
        />
      </div>

      {/* Row 3: Role */}
      <div className="flex items-center gap-2">
        <label htmlFor={`stem-role-${track.id}`} className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider w-12 flex-shrink-0">
          Role
        </label>
        <Select
          id={`stem-role-${track.id}`}
          value={track.role}
          onChange={(e) => onRoleChange(track.id, e.target.value as Role)}
          className="flex-1"
        >
          {INSTRUMENT_ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABEL[r]}
            </option>
          ))}
        </Select>
      </div>
    </div>
  );
}

/** The list of stems, grouped by instrument. */
export function StemsCard({
  stems,
  onAdd,
  onDelete,
  onLabelChange,
  onRoleChange,
}: { stems: CustomTrack[]; onAdd: () => void } & StemHandlers) {
  const stemsByRole = useMemo(() => {
    const groups: Record<string, CustomTrack[]> = {};
    for (const stem of stems) {
      (groups[stem.role] ??= []).push(stem);
    }
    return groups;
  }, [stems]);

  return (
    <Card className="border-border bg-card/40 rounded-2xl">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-bold text-foreground">
            Stems ({stems.length})
          </CardTitle>
          <Button
            onClick={onAdd}
            className="bg-btn-bg hover:bg-btn-hover border border-dialog-border text-foreground rounded-xl font-bold flex items-center gap-1.5 h-8"
          >
            <Plus className="w-3.5 h-3.5" /> Add Stem
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {stems.length === 0 ? (
          <EmptyState
            icon={Music}
            title="No Stems"
            description="Upload audio or video stems to build your original song."
            action={
              <Button
                onClick={onAdd}
                className="bg-btn-bg hover:bg-btn-hover border border-dialog-border text-foreground rounded-xl font-bold flex items-center gap-1.5 mx-auto"
              >
                <Plus className="w-4 h-4" /> Upload First Stem
              </Button>
            }
          />
        ) : (
          INSTRUMENT_ROLES.filter((r) => (stemsByRole[r] ?? []).length > 0).map((role) => (
            <div key={role} className="space-y-2">
              <div className="flex items-center gap-2">
                <span className={cn("text-[11px] font-bold text-white px-2 py-0.5 rounded-md", ROLE_COLORS[role])}>
                  {ROLE_LABEL[role]}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {(stemsByRole[role] ?? []).length} stem{(stemsByRole[role] ?? []).length === 1 ? "" : "s"}
                </span>
              </div>
              {(stemsByRole[role] ?? []).map((track) => (
                <StemRow
                  key={track.id}
                  track={track}
                  onDelete={onDelete}
                  onLabelChange={onLabelChange}
                  onRoleChange={onRoleChange}
                />
              ))}
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
