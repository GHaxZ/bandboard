"use client";

import { Loader2, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { loadYoutubeApi, useYoutubeApi } from "@/hooks/useYoutubeApi";

/** Covers a YouTube player until its API is ready, and offers a retry if it
 *  cannot be loaded (offline, blocked network, ad blocker). */
export function YouTubeStatus() {
  const status = useYoutubeApi();
  if (status === "ready") return null;

  return (
    <div
      role="status"
      className="absolute inset-0 z-25 bg-background/95 flex flex-col items-center justify-center gap-2 p-4 text-center"
    >
      {status === "failed" ? (
        <>
          <WifiOff className="w-6 h-6 text-muted-foreground" />
          <p className="text-xs text-muted-foreground max-w-xs">
            YouTube could not be loaded. Check your connection or ad blocker.
          </p>
          <Button size="sm" variant="secondary" onClick={loadYoutubeApi} className="rounded-xl text-xs font-bold">
            Try Again
          </Button>
        </>
      ) : (
        <>
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-xs text-muted-foreground">Loading YouTube player...</p>
        </>
      )}
    </div>
  );
}
