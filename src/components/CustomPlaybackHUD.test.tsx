// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, createEvent, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CustomPlaybackHUD } from "./CustomPlaybackHUD";

const engine = { playPause: vi.fn(), seekBy: vi.fn(), seekTo: vi.fn(), getCurrentTime: () => 50, duration: 200, isPlaying: false };
let bar: HTMLElement;

// jsdom has no PointerEvent coordinates, so set them on the event.
function pointer(type: "pointerDown" | "pointerMove" | "pointerUp" | "pointerCancel", clientX: number) {
  const event = createEvent[type](bar);
  Object.defineProperties(event, { clientX: { value: clientX }, button: { value: 0 }, pointerId: { value: 1 } });
  fireEvent(bar, event);
}

beforeEach(async () => {
  render(<CustomPlaybackHUD engine={engine} isPlaying={false} />);
  bar = screen.getByRole("slider", { name: "Seek" });
  bar.setPointerCapture = vi.fn();
  bar.getBoundingClientRect = () => ({ left: 100, width: 400 }) as DOMRect;
  await waitFor(() => expect(bar.getAttribute("aria-valuenow")).toBe("50"));
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe("seek bar", () => {
  it("follows a drag past its edge and seeks once, on release", () => {
    pointer("pointerDown", 200);
    pointer("pointerMove", 300);
    expect(bar.getAttribute("aria-valuetext")).toBe("1:40 of 3:20");
    expect(engine.seekTo).not.toHaveBeenCalled();
    pointer("pointerMove", 900);
    pointer("pointerUp", 900);
    expect(engine.seekTo).toHaveBeenCalledExactlyOnceWith(200);
    pointer("pointerMove", 150);
    expect(engine.seekTo).toHaveBeenCalledOnce();
  });
  it("does not seek when the browser cancels the touch", () => {
    pointer("pointerDown", 200);
    pointer("pointerCancel", 200);
    expect(engine.seekTo).not.toHaveBeenCalled();
  });
  it("moves with the arrow, Home and End keys", () => {
    fireEvent.keyDown(bar, { key: "ArrowRight" });
    expect(engine.seekTo).toHaveBeenLastCalledWith(55);
    fireEvent.keyDown(bar, { key: "End" });
    expect(engine.seekTo).toHaveBeenLastCalledWith(200);
    fireEvent.keyDown(bar, { key: "Home" });
    expect(engine.seekTo).toHaveBeenLastCalledWith(0);
  });
});
