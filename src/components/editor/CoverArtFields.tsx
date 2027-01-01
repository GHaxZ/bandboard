"use client";

import { Image as ImageIcon, Music, Trash2 } from "lucide-react";

export function CoverArtFields({
  preview,
  onSelect,
  onRemove,
}: {
  preview: string | null;
  onSelect: (file: File) => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-2 flex-shrink-0">
      <div className="w-24 h-24 rounded-xl border border-border overflow-hidden flex items-center justify-center bg-muted/30">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Cover art" className="w-full h-full object-cover" />
        ) : (
          <Music className="w-8 h-8 text-muted-foreground" />
        )}
      </div>
      <div className="flex gap-1.5">
        <label className="text-[11px] font-bold text-accent-text hover:text-foreground cursor-pointer bg-btn-bg hover:bg-btn-hover border border-dialog-border rounded-lg px-2 py-1 flex items-center gap-1 focus-within:ring-3 focus-within:ring-ring/50">
          <ImageIcon className="w-3 h-3" /> Browse
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onSelect(f);
              // Lets the same file be chosen again after removing it.
              e.target.value = "";
            }}
          />
        </label>
        {preview && (
          <button
            onClick={onRemove}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-destructive hover:bg-destructive/10 bg-background border border-destructive/30 rounded-lg px-2 py-1"
          >
            <Trash2 className="w-3 h-3" /> Remove
          </button>
        )}
      </div>
    </div>
  );
}
