"use client";

import { useState } from "react";
import { Music, Pause, Play, Square, ZoomIn } from "lucide-react";
import { TrackLanes } from "@/components/TrackLanes";
import { VolumeSpeedControls } from "@/components/VolumeSpeedControls";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import type { useMultiTrackPlayer } from "@/hooks/useMultiTrackPlayer";
import {
  DAW_PX_PER_SEC_DEFAULT,
  DAW_PX_PER_SEC_MAX,
  DAW_PX_PER_SEC_MIN,
} from "@/lib/constants";
import { formatTime } from "@/lib/utils";
import { usePlayerStore } from "@/stores/player-store";
import type { CustomTrack } from "@/types/models";

/** Timeline to place the stems, with transport, volume, speed and zoom. */
export function ArrangeCard({
  stems,
  player,
  mutedTrackIds,
  soloTrackIds,
  onToggleMute,
  onToggleSolo,
  onMove,
  onTrackMetadata,
  getStreamUrl,
}: {
  stems: CustomTrack[];
  player: ReturnType<typeof useMultiTrackPlayer>;
  mutedTrackIds: Set<string>;
  soloTrackIds: Set<string>;
  onToggleMute: (trackId: string) => void;
  onToggleSolo: (trackId: string) => void;
  onMove: (trackId: string, startOffset: number) => void;
  onTrackMetadata: (trackId: string, duration: number) => void;
  getStreamUrl: (trackId: string) => string;
}) {
  const [pxPerSec, setPxPerSec] = useState(DAW_PX_PER_SEC_DEFAULT);
  const volume = usePlayerStore((s) => s.volume);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const speed = usePlayerStore((s) => s.speed);
  const setSpeed = usePlayerStore((s) => s.setSpeed);
  const setPlaying = usePlayerStore((s) => s.setPlaying);

  function handleStop() {
    setPlaying(false);
    player.seekTo(0);
  }

  if (stems.length === 0) return null;

  return (
    <Card className="border-border bg-card/40 rounded-2xl">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
          <Music className="w-4 h-4 text-muted-foreground" /> Arrange
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Transport bar */}
        <div className="flex items-center gap-3">
          <Button
            onClick={player.playPause}
            className="bg-btn-bg hover:bg-btn-hover border border-dialog-border text-foreground rounded-xl h-10 w-10 p-0 flex items-center justify-center flex-shrink-0"
            title={player.isPlaying ? "Pause" : "Play"}
          >
            {player.isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </Button>
          <Button
            onClick={handleStop}
            variant="ghost"
            className="bg-background border border-border text-muted-foreground hover:text-foreground rounded-xl h-10 w-10 p-0 flex items-center justify-center flex-shrink-0"
            title="Stop"
          >
            <Square className="w-3.5 h-3.5" />
          </Button>
          <span className="text-xs font-mono text-muted-foreground flex-shrink-0">
            {formatTime(player.currentT)} / {formatTime(player.duration)}
          </span>
        </div>

        {/* Timeline */}
        <TrackLanes
          tracks={stems}
          pxPerSec={pxPerSec}
          currentT={player.currentT}
          mutedTrackIds={mutedTrackIds}
          soloTrackIds={soloTrackIds}
          interactive
          onDragEnd={onMove}
          onRulerSeek={(T) => player.seekTo(T)}
          onToggleMute={onToggleMute}
          onToggleSolo={onToggleSolo}
          onZoomChange={setPxPerSec}
          onTrackMetadata={onTrackMetadata}
          registerRef={player.registerRef}
          getStreamUrl={getStreamUrl}
        />
        <p className="text-[11px] text-muted-foreground">
          Drag clips left/right to align. Click or drag the ruler to seek. Ctrl+scroll to zoom. Changes are draft until Save All.
        </p>

        {/* Sliders */}
        <div className="flex items-center gap-3 flex-wrap pt-2 border-t border-border">
          <VolumeSpeedControls
            volume={volume}
            onVolumeChange={setVolume}
            speed={speed}
            onSpeedChange={setSpeed}
            blockClassName="flex-1 min-w-[160px]"
          />

          <div className="flex items-center gap-3 bg-background/40 border border-border px-3.5 py-2 rounded-xl flex-1 min-w-[160px]">
            <span className="text-accent-text flex items-center">
              <ZoomIn className="w-3.5 h-3.5" />
            </span>
            <div className="flex flex-col flex-1">
              <div className="flex items-center justify-between text-[11px] text-muted-foreground font-bold uppercase tracking-wider mb-1.5">
                <span>Zoom</span>
                <span className="text-accent-text font-mono">{Math.round(((pxPerSec - DAW_PX_PER_SEC_MIN) / (DAW_PX_PER_SEC_MAX - DAW_PX_PER_SEC_MIN)) * 100)}%</span>
              </div>
              <Slider
                value={[pxPerSec]}
                onValueChange={(val) => setPxPerSec(Array.isArray(val) ? val[0] : val)}
                aria-label="Timeline zoom"
                min={DAW_PX_PER_SEC_MIN}
                max={DAW_PX_PER_SEC_MAX}
                step={5}
                className="w-full"
              />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
