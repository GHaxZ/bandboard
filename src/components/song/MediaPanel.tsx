"use client";

import { Loader2, type Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CustomMediaPreview } from "@/components/CustomMediaPreview";
import { YouTubePreview } from "@/components/YouTubePreview";
import type { CustomMediaSource } from "@/lib/role-media";

/** Card with a preview of one media slot and the button to change it. */
export function MediaPanel({
  title,
  icon: Icon,
  custom,
  videoId,
  hasDraft,
  hasLink,
  loadingText,
  emptyText,
  ctaText,
  coverArtUrl,
  isLazyLoading,
  onOpen,
}: {
  title: string;
  icon: typeof Play;
  custom: CustomMediaSource | null;
  videoId: string | null;
  hasDraft: boolean;
  hasLink: boolean;
  loadingText: string;
  emptyText: string;
  ctaText: string;
  coverArtUrl: string | null;
  isLazyLoading: boolean;
  onOpen: () => void;
}) {
  return (
    <div className="flex flex-col bg-background border border-border rounded-2xl overflow-hidden shadow-lg">
      <div className="p-4 border-b border-border flex items-center justify-between bg-card/20">
        <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
          <Icon className="w-3.5 h-3.5 text-muted-foreground" /> {title}
        </span>
        <Button
          size="sm"
          onClick={onOpen}
          className="bg-btn-bg hover:bg-btn-hover border border-dialog-border text-foreground rounded-xl text-[11px] font-bold h-8"
        >
          Change
        </Button>
      </div>
      <div className="flex-1 p-4 flex flex-col justify-center min-h-[220px]">
        {custom ? (
          <CustomMediaPreview
            key={custom.key}
            src={custom.src}
            isVideo={custom.isVideo}
            coverArtUrl={coverArtUrl}
            label={custom.label}
          />
        ) : isLazyLoading && !hasLink && !hasDraft ? (
          <div className="flex flex-col items-center justify-center py-8">
            <Loader2 className="w-8 h-8 animate-spin text-primary mb-2" />
            <p className="text-xs text-muted-foreground">{loadingText}</p>
          </div>
        ) : videoId ? (
          <YouTubePreview videoId={videoId} />
        ) : (
          <div className="text-center py-8">
            <p className="text-xs text-muted-foreground mb-4 font-medium">{emptyText}</p>
            <Button
              onClick={onOpen}
              className="bg-btn-bg hover:bg-btn-hover border border-dialog-border text-foreground text-xs rounded-xl"
            >
              {ctaText}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
