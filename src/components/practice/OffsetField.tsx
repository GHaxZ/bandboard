"use client";

import { Clock } from "lucide-react";

/** Start offset of one feed, in seconds, with a button to take the current time. */
export function OffsetField({
  id,
  label,
  value,
  onChange,
  onCapture,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  onCapture: () => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">
          {label} (s)
        </label>
        <button
          type="button"
          onClick={onCapture}
          className="text-[11px] text-accent-text hover:text-foreground px-1.5 py-0.5 bg-accent-soft hover:bg-accent-strong border border-ring/40 rounded flex items-center gap-1 cursor-pointer transition-all"
          title="Capture current playback time"
          aria-label={`Capture current playback time as ${label} offset`}
        >
          <Clock className="w-2.5 h-2.5" /> Capture
        </button>
      </div>
      <div className="flex items-center bg-background/60 border border-border rounded-lg overflow-hidden h-7 w-full justify-between">
        <button
          type="button"
          onClick={() => onChange(Math.min(3600, Math.max(0, (parseFloat(value) || 0) - 0.1)).toFixed(1))}
          aria-label={`Decrease ${label} offset`}
          className="text-xs font-bold text-muted-foreground hover:text-foreground px-2.5 h-full hover:bg-muted/50 border-r border-border cursor-pointer flex items-center justify-center"
        >
          -
        </button>
        <input
          id={id}
          type="number"
          step="0.1"
          min="0"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="bg-transparent text-[11px] text-foreground text-center w-full h-full focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        <button
          type="button"
          onClick={() => onChange(Math.min(3600, (parseFloat(value) || 0) + 0.1).toFixed(1))}
          aria-label={`Increase ${label} offset`}
          className="text-xs font-bold text-muted-foreground hover:text-foreground px-2.5 h-full hover:bg-muted/50 border-l border-border cursor-pointer flex items-center justify-center"
        >
          +
        </button>
      </div>
    </div>
  );
}
