"use client";

import { useEffect, useRef } from "react";

const NON_TEXT_INPUT_TYPES = new Set([
  "button", "checkbox", "color", "file", "hidden", "image", "radio", "range", "reset", "submit",
]);

interface PracticeKeyboardConfig {
  /** Context-specific switch (T): video feed, or auto-advance in a setlist. */
  onSwitch?: () => void;
  onPlayPause?: () => void;
  onSeekBackward?: () => void;
  onSeekForward?: () => void;
  onMarkerJump?: (index: number) => void;
  onJumpToStart?: () => void;
}

/** Global keyboard shortcuts for the player surfaces (PLAN §9.6). */
export function usePracticeKeyboard(config: PracticeKeyboardConfig) {
  const configRef = useRef(config);
  useEffect(() => {
    configRef.current = config;
  }, [config]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;

      const active = document.activeElement;
      const tag = active?.tagName;
      // Typing in notes, other text fields, or rich-text editors must keep
      // numbers and editing keys. Non-text controls still allow marker jumps.
      if (
        tag === "TEXTAREA" ||
        (active as HTMLElement | null)?.isContentEditable ||
        (tag === "INPUT" && !NON_TEXT_INPUT_TYPES.has((active as HTMLInputElement).type))
      ) {
        return;
      }

      // Number shortcuts take priority everywhere outside text entry.
      if (e.key === "0") {
        if (configRef.current.onJumpToStart) {
          e.preventDefault();
          e.stopPropagation();
          configRef.current.onJumpToStart();
        }
        return;
      }
      if (e.key >= "1" && e.key <= "9") {
        if (configRef.current.onMarkerJump) {
          e.preventDefault();
          e.stopPropagation();
          const index = parseInt(e.key, 10) - 1;
          configRef.current.onMarkerJump(index);
        }
        return;
      }

      // Selects keep letters for finding an option.
      if (e.key.toLowerCase() === "t" && tag !== "SELECT") {
        if (configRef.current.onSwitch && !e.repeat) {
          e.preventDefault();
          e.stopPropagation();
          configRef.current.onSwitch();
        }
        return;
      }

      // Preserve native editing/navigation for the remaining form controls.
      // Buttons and tab triggers still respond to playback keys.
      if (tag === "INPUT" || tag === "SELECT") {
        return;
      }
      // A focused seek bar handles the arrow keys itself and keeps focus.
      if (e.key.startsWith("Arrow") && active?.getAttribute?.("role") === "slider") return;

      if (e.key === " ") {
        if (configRef.current.onPlayPause) {
          e.preventDefault();
          e.stopPropagation();
          if (active && active !== document.body) {
            (active as HTMLElement).blur();
          }
          configRef.current.onPlayPause();
        }
        return;
      }
      if (e.key === "ArrowLeft") {
        if (configRef.current.onSeekBackward) {
          e.preventDefault();
          e.stopPropagation();
          if (active && active !== document.body) {
            (active as HTMLElement).blur();
          }
          configRef.current.onSeekBackward();
        }
        return;
      }
      if (e.key === "ArrowRight") {
        if (configRef.current.onSeekForward) {
          e.preventDefault();
          e.stopPropagation();
          if (active && active !== document.body) {
            (active as HTMLElement).blur();
          }
          configRef.current.onSeekForward();
        }
        return;
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, []);
}
