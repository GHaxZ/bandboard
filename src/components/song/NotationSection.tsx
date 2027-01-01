"use client";

import { ChevronDown, ExternalLink, FileText, Music } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn, getAlternativeLinks } from "@/lib/utils";
import type { RoleGroup, Song } from "@/types/models";

function NotationLink({
  href,
  icon: Icon,
  label,
  className,
  iconClassName,
}: {
  href: string;
  icon: typeof Music;
  label: string;
  className: string;
  iconClassName: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        buttonVariants({ variant: "default", size: "sm" }),
        "rounded-xl flex items-center gap-1.5 text-xs font-bold py-2 px-3 transition-all",
        className
      )}
    >
      <Icon className={`w-3.5 h-3.5 ${iconClassName}`} />
      {label}
      <ExternalLink className="w-3 h-3 text-muted-foreground" />
    </a>
  );
}

function TuningChip({ tuning }: { tuning: string }) {
  return (
    <div className="flex items-center gap-1.5 bg-card border border-border px-2.5 py-1 rounded-lg">
      <span className="text-[11px] text-muted-foreground uppercase tracking-wider font-bold">
        Tuning:
      </span>
      <span className="text-xs font-mono font-bold text-muted-foreground tracking-wide">
        {tuning}
      </span>
    </div>
  );
}

/** The links that make sense for an instrument: tab, sheet, chords or lyrics. */
function NotationLinks({
  song,
  role,
  links,
}: {
  song: Song;
  role: RoleGroup["role"];
  links: ReturnType<typeof getAlternativeLinks>;
}) {
  const tab = (
    <NotationLink
      href={links.tab}
      icon={Music}
      label="Interactive Tab"
      className="bg-btn-bg hover:bg-btn-hover border border-dialog-border text-foreground"
      iconClassName="text-primary"
    />
  );
  const sheetAndChords = (
    <>
      <NotationLink
        href={links.sheet}
        icon={FileText}
        label="Sheet Music"
        className="bg-accent-soft hover:bg-accent-strong border border-ring/40 text-foreground"
        iconClassName="text-role-keys"
      />
      <NotationLink
        href={links.chords}
        icon={FileText}
        label="Chords Sheet"
        className="bg-success/10 hover:bg-success/20 border border-success/40 text-foreground"
        iconClassName="text-role-bass"
      />
    </>
  );

  if (role === "Guitar" || role === "Bass") {
    return (
      <>
        {tab}
        {sheetAndChords}
      </>
    );
  }
  if (role === "Piano/Keyboard") return sheetAndChords;
  if (role === "Vocals") {
    return (
      <>
        <NotationLink
          href={
            song.lyricsUrl ||
            `https://genius.com/search?q=${encodeURIComponent(song.artist + " " + song.title)}`
          }
          icon={FileText}
          label="Open Lyrics"
          className="bg-role-drums/10 hover:bg-role-drums/20 border-role-drums/40 text-foreground"
          iconClassName="text-role-drums"
        />
        {tab}
      </>
    );
  }
  return tab;
}

/** Tab, sheet and lyrics links for every part of one instrument. */
export function NotationSection({
  song,
  roleGroup,
  expanded,
  onToggle,
}: {
  song: Song;
  roleGroup: RoleGroup;
  /** Parts the member opened or closed, by track id. The first starts open. */
  expanded: Record<string, boolean>;
  onToggle: (trackId: string, isExpanded: boolean) => void;
}) {
  const hasTuning = roleGroup.role === "Guitar" || roleGroup.role === "Bass";

  return (
    <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
      <div>
        <h4 className="font-heading font-bold text-sm text-muted-foreground flex items-center gap-1.5">
          <Music className="w-4 h-4 text-muted-foreground" />{" "}
          {roleGroup.role === "Vocals" ? "Lyrics" : "Notation & Sheets"}
        </h4>
        <p className="text-xs text-muted-foreground mt-1 font-medium">
          {roleGroup.role === "Vocals"
            ? "Select a vocalist track to open lyrics reference."
            : "Select a track representation below to open notation."}
        </p>
      </div>

      <div className="space-y-3">
        {roleGroup.tracks.map((track, idx) => {
          const isMultiple = roleGroup.tracks.length > 1;
          const isExpanded =
            !isMultiple || (expanded[track.id] ?? idx === 0);
          const links = getAlternativeLinks(track.tabLink);

          return (
            <div
              key={track.id}
              className="bg-background/60 border border-border rounded-2xl overflow-hidden transition-all duration-200"
            >
              {isMultiple ? (
                <button
                  type="button"
                  onClick={() => onToggle(track.id, !isExpanded)}
                  className="w-full text-left p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-card/40 transition-colors cursor-pointer"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs font-heading font-bold text-foreground">
                      {track.instrumentName}{" "}
                      {track.details ? `— ${track.details}` : ""}
                    </span>
                    <span className="text-[11px] text-muted-foreground font-medium">
                      Track {idx + 1}
                    </span>
                  </div>

                  <div className="flex items-center gap-3.5">
                    {hasTuning && (
                      <TuningChip tuning={track.tuning} />
                    )}
                    <ChevronDown
                      className={cn(
                        "w-4 h-4 text-muted-foreground transition-transform duration-200",
                        isExpanded && "rotate-180"
                      )}
                    />
                  </div>
                </button>
              ) : (
                <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60">
                  <div>
                    <span className="text-xs font-heading font-bold text-foreground">
                      {track.instrumentName}{" "}
                      {track.details ? `— ${track.details}` : ""}
                    </span>
                  </div>
                  {hasTuning && (
                    <TuningChip tuning={track.tuning} />
                  )}
                </div>
              )}

              {isExpanded && (
                <div className={cn("px-4 pb-4 space-y-3", !isMultiple && "pt-4")}>
                  {isMultiple && <div className="border-t border-border/60 my-2" />}
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <NotationLinks song={song} role={roleGroup.role} links={links} />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
