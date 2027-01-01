// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

const script = () => document.getElementById("youtube-iframe-api") as HTMLScriptElement;
// The API status lives in the module, so load a fresh copy for each test.
async function renderStatus() {
  const { YouTubeStatus } = await import("./YouTubeStatus");
  return render(<YouTubeStatus />);
}

beforeEach(() => { vi.resetModules(); vi.useFakeTimers(); });
afterEach(() => { cleanup(); vi.useRealTimers(); delete window.YT; script()?.remove(); });

describe("YouTube player status", () => {
  it("disappears once YouTube is ready", async () => {
    const { container } = await renderStatus();
    expect(screen.getByText("Loading YouTube player...")).toBeTruthy();
    act(() => window.onYouTubeIframeAPIReady!());
    expect(container.innerHTML).toBe("");
  });
  it("reports a blocked script at once and can retry", async () => {
    const { container } = await renderStatus();
    const blocked = script();
    fireEvent.error(blocked);
    fireEvent.click(screen.getByRole("button", { name: "Try Again" }));
    expect(screen.getByText("Loading YouTube player...")).toBeTruthy();
    expect(script()).not.toBe(blocked);
    act(() => window.onYouTubeIframeAPIReady!());
    expect(container.innerHTML).toBe("");
  });
  it("gives up waiting, but still recovers if YouTube arrives late", async () => {
    const { container } = await renderStatus();
    act(() => { vi.advanceTimersByTime(15_000); });
    expect(screen.getByText(/could not be loaded/)).toBeTruthy();
    act(() => window.onYouTubeIframeAPIReady!());
    expect(container.innerHTML).toBe("");
  });
});
