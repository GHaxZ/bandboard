"use client";

import { useEffect, useRef, type RefObject } from "react";
import { toast } from "sonner";
import { getUserSettings, saveUserSettings } from "@/app/actions/user";
import {
  readDeviceSpeedClient,
  readDeviceVolumeClient,
  writeDeviceSpeed,
  writeDeviceVolume,
} from "@/lib/device-media";
import { usePlayerStore } from "@/stores/player-store";

/** One saved preference: its last stored value, and counters to tell whether a
 *  newer choice was made while a save was running. */
interface Preference<T> {
  version: number;
  savedVersion: number;
  saved: T;
}

/** Loads the member's autoplay settings, starts the first countdown and saves
 *  changes. Volume and speed are kept per device. */
export function useAutoplaySettings(queueLength: number) {
  const autoplayEnabled = usePlayerStore((s) => s.autoplayEnabled);
  const setAutoplayEnabled = usePlayerStore((s) => s.setAutoplayEnabled);
  const transitionTimeout = usePlayerStore((s) => s.transitionTimeout);
  const setTransitionTimeout = usePlayerStore((s) => s.setTransitionTimeout);
  const volume = usePlayerStore((s) => s.volume);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const speed = usePlayerStore((s) => s.speed);
  const setSpeed = usePlayerStore((s) => s.setSpeed);

  const autoplayPreferenceRef = useRef<Preference<boolean>>({ version: 0, savedVersion: 0, saved: autoplayEnabled });
  const timeoutPreferenceRef = useRef<Preference<number>>({ version: 0, savedVersion: 0, saved: transitionTimeout });
  const settingsSaveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const settingsMountedRef = useRef(false);

  // Load autoplay settings from DB, then bootstrap countdown. If the settings
  // fetch rejects, still bootstrap — otherwise the session sits on the
  // countdown overlay forever with an unhandled rejection.
  useEffect(() => {
    let canceled = false;
    settingsMountedRef.current = true;
    setVolume(readDeviceVolumeClient());
    setSpeed(readDeviceSpeedClient());
    getUserSettings()
      .then((s) => {
        if (canceled) return;
        // A late settings response must not undo a choice already made here.
        if (autoplayPreferenceRef.current.savedVersion === 0) autoplayPreferenceRef.current.saved = s.autoplayEnabled;
        if (timeoutPreferenceRef.current.savedVersion === 0) timeoutPreferenceRef.current.saved = s.autoplayTimeout;
        if (autoplayPreferenceRef.current.version === 0) setAutoplayEnabled(s.autoplayEnabled);
        if (timeoutPreferenceRef.current.version === 0) setTransitionTimeout(s.autoplayTimeout);
      })
      .catch(() => {})
      .finally(() => {
        if (canceled) return;
        const state = usePlayerStore.getState();
        if (!state.sessionStarted && state.countdown === null && !state.finished && queueLength > 0) {
          state.startCountdown();
        }
      });
    return () => {
      canceled = true;
      settingsMountedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist volume/speed changes to device cookies (skip-first: hydration
  // above sets the store from the same cookies).
  const mediaPersistSkipRef = useRef(true);
  useEffect(() => {
    if (mediaPersistSkipRef.current) {
      mediaPersistSkipRef.current = false;
      return;
    }
    writeDeviceVolume(volume);
    writeDeviceSpeed(speed);
  }, [volume, speed]);

  /** Shows a choice at once, saves it, and takes it back if saving fails. */
  async function savePreference<T>(
    ref: RefObject<Preference<T>>,
    value: T,
    apply: (value: T) => void,
    patch: Parameters<typeof saveUserSettings>[0],
    messages: { saved?: string; failed: string }
  ) {
    const preference = ref.current;
    const version = ++preference.version;
    apply(value);
    // Serialize writes so rapid changes are saved in the same order as the UI.
    const request = settingsSaveQueueRef.current.then(() => saveUserSettings(patch));
    settingsSaveQueueRef.current = request.then(() => {}, () => {});
    const isLatest = () => settingsMountedRef.current && preference.version === version;
    try {
      const res = await request;
      if (!res.success) throw new Error(res.error);
      preference.saved = value;
      preference.savedVersion = version;
      if (messages.saved && isLatest()) toast.success(messages.saved);
    } catch (err) {
      console.error(err);
      if (isLatest()) {
        apply(preference.saved);
        toast.error(messages.failed);
      }
    }
  }

  return {
    changeAutoplayEnabled: (enabled: boolean) =>
      savePreference(autoplayPreferenceRef, enabled, setAutoplayEnabled, { autoplayEnabled: enabled }, {
        saved: `Autoplay next song ${enabled ? "enabled" : "disabled"}`,
        failed: "Failed to save autoplay setting",
      }),
    changeTransitionTimeout: (seconds: number) =>
      savePreference(timeoutPreferenceRef, seconds, setTransitionTimeout, { autoplayTimeout: seconds }, {
        failed: "Failed to save transition timer",
      }),
  };
}
