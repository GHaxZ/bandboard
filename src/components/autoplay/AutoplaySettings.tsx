"use client";

import { Gauge, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { INSTRUMENT_ROLES, ROLE_LABEL, type Role } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { usePlayerStore } from "@/stores/player-store";

/** Instrument, auto-advance, timer, volume and speed for setlist practice. */
export function AutoplaySettings({
  instrument,
  onInstrumentChange,
  onAutoplayEnabledChange,
  onTransitionTimeoutChange,
}: {
  instrument: Role;
  onInstrumentChange: (role: string) => void;
  onAutoplayEnabledChange: (enabled: boolean) => void;
  onTransitionTimeoutChange: (seconds: number) => void;
}) {
  const autoplayEnabled = usePlayerStore((s) => s.autoplayEnabled);
  const transitionTimeout = usePlayerStore((s) => s.transitionTimeout);
  const volume = usePlayerStore((s) => s.volume);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const speed = usePlayerStore((s) => s.speed);
  const setSpeed = usePlayerStore((s) => s.setSpeed);

  return (
    <div className="p-4 border-b border-border space-y-4 flex-shrink-0 bg-card/40">
      <div className="space-y-1.5">
        <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">
          Practice Instrument
        </span>
        <Tabs
          value={instrument}
          onValueChange={onInstrumentChange}
          className="w-full"
        >
          <TabsList className="bg-background border border-border p-0.5 rounded-xl h-auto flex w-full">
            {INSTRUMENT_ROLES.filter((r) => r !== "Other").map((inst) => (
              <TabsTrigger
                key={inst}
                value={inst}
                className="px-1 py-1 text-[11px] font-bold rounded-lg data-[state=active]:bg-muted data-[state=active]:text-foreground text-muted-foreground hover:text-foreground transition-all cursor-pointer flex-1 text-center"
              >
                {ROLE_LABEL[inst]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      <div className="space-y-3">
        <div className="space-y-1.5">
          <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">
            Auto-advance
          </span>
          <div className="flex bg-background/60 p-1 border border-border rounded-xl gap-1 w-full justify-between">
            <Button
              onClick={() => onAutoplayEnabledChange(true)}
              title="Switch auto-advance (hotkey T)"
              className={cn(
                "text-xs font-bold px-3 py-1 h-7 rounded-lg transition-all border-0 flex-1 cursor-pointer animate-none",
                autoplayEnabled
                  ? "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground"
                  : "bg-transparent text-muted-foreground hover:text-foreground hover:bg-card/40"
              )}
            >
              On
            </Button>
            <Button
              onClick={() => onAutoplayEnabledChange(false)}
              title="Switch auto-advance (hotkey T)"
              className={cn(
                "text-xs font-bold px-3 py-1 h-7 rounded-lg transition-all border-0 flex-1 cursor-pointer animate-none",
                !autoplayEnabled
                  ? "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground"
                  : "bg-transparent text-muted-foreground hover:text-foreground hover:bg-card/40"
              )}
            >
              Off
            </Button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 pt-1">
          <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">
            Transition Timer:
          </span>
          <div className="flex items-center bg-background/60 border border-border rounded-lg overflow-hidden h-7 w-20 justify-between">
            <button
              type="button"
              onClick={() => onTransitionTimeoutChange(Math.max(1, transitionTimeout - 1))}
              aria-label="Shorten transition timer"
              className="text-xs font-bold text-muted-foreground hover:text-foreground px-1.5 h-full hover:bg-muted/50 border-r border-border cursor-pointer flex items-center justify-center"
            >
              -
            </button>
            <span className="text-[11px] font-mono text-foreground font-bold w-full text-center">
              {transitionTimeout}s
            </span>
            <button
              type="button"
              onClick={() => onTransitionTimeoutChange(Math.min(60, transitionTimeout + 1))}
              aria-label="Lengthen transition timer"
              className="text-xs font-bold text-muted-foreground hover:text-foreground px-1.5 h-full hover:bg-muted/50 border-l border-border cursor-pointer flex items-center justify-center"
            >
              +
            </button>
          </div>
        </div>

        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">
              Volume
            </span>
            <span className="text-[11px] font-mono text-accent-text font-bold">{volume}%</span>
          </div>
          <div className="flex items-center bg-background/60 border border-border px-3.5 py-2 rounded-xl gap-3">
            <button
              onClick={() => setVolume(volume === 0 ? 100 : 0)}
              aria-label={volume === 0 ? "Unmute" : "Mute"}
              title={volume === 0 ? "Unmute" : "Mute"}
              className="text-accent-text hover:text-accent-text-strong transition-colors cursor-pointer border-0 bg-transparent p-2 -m-2 rounded-md flex items-center"
            >
              {volume === 0 ? (
                <VolumeX className="w-3.5 h-3.5" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>
            <Slider
              value={[volume]}
              onValueChange={(val) => setVolume(Array.isArray(val) ? val[0] : val)}
              aria-label="Volume"
              min={0}
              max={100}
              step={1}
              className="w-full"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">
              Playback Speed
            </span>
            <span className="text-[11px] font-mono text-accent-text font-bold">
              {speed.toFixed(2)}x
            </span>
          </div>
          <div className="flex items-center bg-background/60 border border-border px-3.5 py-2 rounded-xl gap-3">
            <span className="text-accent-text flex items-center">
              <Gauge className="w-3.5 h-3.5" />
            </span>
            <Slider
              value={[speed]}
              onValueChange={(val) => setSpeed(Array.isArray(val) ? val[0] : val)}
              aria-label="Playback speed"
              min={0.5}
              max={2.0}
              step={0.05}
              className="w-full"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
