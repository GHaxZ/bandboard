"use client";

import type { SkipOverlay } from "@/hooks/useSkipOverlay";

/** Shows "-5s" or "+5s" over the player for a moment. */
export function SkipIndicator({ skipOverlay }: { skipOverlay: SkipOverlay }) {
  if (!skipOverlay) return null;
  return (
    <div
      key={skipOverlay.key}
      className="absolute inset-0 flex items-center justify-center pointer-events-none z-30 bg-transparent"
    >
      <div className="bg-black/80 text-foreground rounded-full w-24 h-24 flex flex-col items-center justify-center backdrop-blur-md border border-white/10 animate-skip-alert shadow-2xl">
        <span className="text-2xl font-bold">
          {skipOverlay.type === "back" ? "◀◀" : "▶▶"}
        </span>
        <span className="text-xs font-bold font-mono mt-0.5">
          {skipOverlay.type === "back" ? "-5s" : "+5s"}
        </span>
      </div>
    </div>
  );
}
