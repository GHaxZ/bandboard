"use client";

import { Button } from "@/components/ui/button";
import type { MediaType } from "@/lib/role-media";
import { cn } from "@/lib/utils";

/** Switches between the backing track and the lesson video. */
export function FeedSwitch({
  activeVideo,
  isVocals,
  onToggle,
}: {
  activeVideo: MediaType | undefined;
  isVocals: boolean;
  onToggle: () => void;
}) {
  const feeds: [MediaType, string][] = [
    ["backing", isVocals ? "Instrumental" : "Backing Track"],
    ["tab", isVocals ? "Vocal reference" : "Tab"],
  ];
  return (
    <div className="flex bg-background/60 p-1 border border-border rounded-xl gap-1 w-full justify-between">
      {feeds.map(([feed, label]) => (
        <Button
          key={feed}
          onClick={() => { if (activeVideo !== feed) onToggle(); }}
          title="Switch feed (hotkey T)"
          className={cn(
            "text-xs font-bold px-3 py-1.5 h-8 rounded-lg transition-all border-0 flex-1 cursor-pointer",
            activeVideo === feed
              ? "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground"
              : "bg-transparent text-muted-foreground hover:text-foreground hover:bg-card/40"
          )}
        >
          {label}
        </Button>
      ))}
    </div>
  );
}
