import { useEffect, useSyncExternalStore } from "react";

declare global {
  interface Window {
    YT?: {
      Player: new (id: string | HTMLElement, opts: Record<string, unknown>) => unknown;
      PlayerState: { ENDED: number; PLAYING: number; PAUSED: number };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

export type YoutubeApiStatus = "idle" | "loading" | "ready" | "failed";

const SCRIPT_ID = "youtube-iframe-api";
const LOAD_TIMEOUT_MS = 15_000;

let status: YoutubeApiStatus = "idle";
const listeners = new Set<() => void>();

function setStatus(next: YoutubeApiStatus) {
  status = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** Load YouTube's IFrame API once. Calling it again after a failure retries. */
export function loadYoutubeApi(): void {
  if (status === "loading" || status === "ready") return;
  if (window.YT?.Player) {
    setStatus("ready");
    return;
  }
  setStatus("loading");

  const finish = (next: "ready" | "failed") => {
    clearInterval(poll);
    clearTimeout(timeout);
    // A slow script may still arrive after the timeout.
    if (status !== "ready") setStatus(next);
  };
  // Some setups don't fire the ready callback reliably.
  const poll = setInterval(() => { if (window.YT?.Player) finish("ready"); }, 100);
  const timeout = setTimeout(() => finish("failed"), LOAD_TIMEOUT_MS);

  const previous = window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady = () => {
    previous?.();
    finish("ready");
  };

  document.getElementById(SCRIPT_ID)?.remove();
  const script = document.createElement("script");
  script.id = SCRIPT_ID;
  script.src = "https://www.youtube.com/iframe_api";
  script.onerror = () => finish("failed");
  document.head.appendChild(script);
}

/** Track the YouTube IFrame API, loading it once something on the page needs it. */
export function useYoutubeApi(enabled = true): YoutubeApiStatus {
  const current = useSyncExternalStore(subscribe, () => status, () => "idle" as const);
  useEffect(() => {
    if (enabled) loadYoutubeApi();
  }, [enabled]);
  return current;
}
