// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SongDetailClient } from "@/app/(dashboard)/songs/[id]/SongDetailClient";
import { useSaveBarStore } from "@/stores/save-bar-store";
import { coverSong } from "@/test/fixtures";
import { SaveBar } from "./SaveBar";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => router, usePathname: () => "/songs/a", useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/app/actions/songs", () => ({ deleteSong: vi.fn(), getSongDetails: vi.fn() }));
vi.mock("./OriginalSongDashboard", () => ({ OriginalSongDashboard: () => null }));
vi.mock("./SongDashboard", () => ({
  SongDashboard: ({ onPractice }: { onPractice: () => void }) => <button onClick={onPractice}>Practice</button>,
}));

const onRevert = vi.fn();
function setNotes(isDirty: boolean) {
  useSaveBarStore.getState().register("notes", { label: "Notes", isDirty, isSaving: false, onSave: vi.fn(), onRevert });
}
function renderPage() {
  render(<><SongDetailClient songId="a" initialSong={coverSong("a")} preferredInstrument="Guitar" /><SaveBar /></>);
}

beforeEach(() => { vi.clearAllMocks(); onRevert.mockImplementation(() => setNotes(false)); });
afterEach(() => { cleanup(); useSaveBarStore.setState({ slots: {}, guardOpen: false, pendingNav: null }); });

describe("leaving for practice mode", () => {
  it("goes straight there without unsaved changes", async () => {
    renderPage();
    await userEvent.click(screen.getByRole("button", { name: "Practice" }));
    expect(router.push).toHaveBeenCalledWith("/songs/a/practice");
  });

  it("asks first with unsaved notes, and keeps them when you stay", async () => {
    renderPage();
    act(() => setNotes(true));
    await userEvent.click(screen.getByRole("button", { name: "Practice" }));
    expect(router.push).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Stay on page" }));
    expect(router.push).not.toHaveBeenCalled();
    expect(onRevert).not.toHaveBeenCalled();
  });

  it("leaves after you choose to discard", async () => {
    renderPage();
    act(() => setNotes(true));
    await userEvent.click(screen.getByRole("button", { name: "Practice" }));
    await userEvent.click(screen.getByRole("button", { name: "Discard & Leave" }));
    expect(onRevert).toHaveBeenCalledOnce();
    expect(router.push).toHaveBeenCalledWith("/songs/a/practice");
  });
});
