// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { updateRoleGroupCustomArtifact } from "@/app/actions/songs";
import { useSaveBarStore } from "@/stores/save-bar-store";
import { coverSong } from "@/test/fixtures";
import { SongDashboard } from "./SongDashboard";

vi.mock("@/app/actions/songs", () => ({
  updateRoleGroupVideo: vi.fn(), removeRoleGroupCustomArtifact: vi.fn(), refreshSongMetadata: vi.fn(),
  updateRoleGroupCustomArtifact: vi.fn(async () => ({ success: true })),
  lazyLoadTrackMedia: vi.fn(async () => ({ success: true })), searchYouTubeVideosAction: vi.fn(async () => []),
}));
vi.mock("@/app/actions/user", () => ({
  getSongProgress: vi.fn(async () => ({ status: "not_started", speed: 100, notes: "", scratchpadNotes: null, practiceMarkers: null, offsets: {} })),
  saveSongProgress: vi.fn(),
}));

const onRefresh = vi.fn();
const dashboard = (id: string) => <SongDashboard song={coverSong(id)} onRefresh={onRefresh} preferredInstrument="Guitar" />;
const notes = async () => (await screen.findByRole("textbox")) as HTMLTextAreaElement;

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => "blob:preview");
  URL.revokeObjectURL = vi.fn();
  HTMLMediaElement.prototype.canPlayType = () => "probably";
});
afterEach(() => { cleanup(); useSaveBarStore.setState({ slots: {} }); vi.unstubAllGlobals(); vi.clearAllMocks(); });

describe("song dashboard", () => {
  it("keeps unsaved notes when switching instrument", async () => {
    render(dashboard("a"));
    await userEvent.type(await notes(), "Slower in the bridge");
    await userEvent.click(screen.getByRole("tab", { name: /bass/i }));
    expect((await notes()).value).toBe("Slower in the bridge");
    await userEvent.click(screen.getByRole("tab", { name: /guitar/i }));
    expect((await notes()).value).toBe("Slower in the bridge");
  });

  it("does not carry notes over to another song", async () => {
    const { rerender } = render(dashboard("a"));
    await userEvent.type(await notes(), "Only for song a");
    rerender(dashboard("b"));
    await waitFor(async () => expect((await notes()).value).toBe(""));
  });

  it("uploads a chosen file for its slot and attaches it", async () => {
    const upload = vi.fn(async (_url: string, init: RequestInit) => {
      void init;
      return Response.json({ track: { id: "file-1" } });
    });
    vi.stubGlobal("fetch", upload);
    render(dashboard("a"));
    await notes();
    await userEvent.click(screen.getAllByRole("button", { name: /change|select|choose|search/i })[0]);
    const input = await waitFor(() => {
      const element = document.querySelector<HTMLInputElement>('input[type="file"]');
      expect(element).not.toBeNull();
      return element!;
    });
    await userEvent.upload(input, new File(["sound"], "backing.mp3", { type: "audio/mpeg" }));
    await waitFor(() => expect(useSaveBarStore.getState().slots["song-media"]?.isDirty).toBe(true));
    await act(async () => { await useSaveBarStore.getState().slots["song-media"].onSave(); });
    const form = upload.mock.calls[0][1].body as FormData;
    expect(Object.fromEntries([...form].filter(([name]) => name !== "file"))).toEqual({
      songId: "a", role: "Guitar", label: "backing", kind: "backing",
    });
    expect(updateRoleGroupCustomArtifact).toHaveBeenCalledWith("a-Guitar", "backing", "file-1");
  });
});
