import { beforeEach, describe, expect, it, vi } from "vitest";
import { navigateWithGuard, revertAllDirty, useSaveBarStore } from "./save-bar-store";

function slot(isDirty: boolean) {
  return { label: "Practice log", isDirty, isSaving: false, onSave: vi.fn(), onRevert: vi.fn() };
}

beforeEach(() => {
  useSaveBarStore.setState({ slots: {} });
  useSaveBarStore.getState().closeGuard();
});

describe("navigateWithGuard", () => {
  it("navigates immediately when nothing is unsaved", () => {
    const nav = vi.fn();
    useSaveBarStore.getState().register("log", slot(false));
    navigateWithGuard(nav);
    expect(nav).toHaveBeenCalledOnce();
    expect(useSaveBarStore.getState().guardOpen).toBe(false);
  });

  it("asks first and keeps the navigation pending while something is unsaved", () => {
    const nav = vi.fn();
    const dirty = slot(true);
    useSaveBarStore.getState().register("log", dirty);
    navigateWithGuard(nav);
    expect(nav).not.toHaveBeenCalled();
    expect(dirty.onRevert).not.toHaveBeenCalled();
    expect(useSaveBarStore.getState()).toMatchObject({ guardOpen: true, pendingNav: nav });
  });

  it("reverts only the unsaved sections when leaving", () => {
    const dirty = slot(true);
    const clean = slot(false);
    useSaveBarStore.getState().register("log", dirty);
    useSaveBarStore.getState().register("media", clean);
    revertAllDirty();
    expect(dirty.onRevert).toHaveBeenCalledOnce();
    expect(clean.onRevert).not.toHaveBeenCalled();
  });
});
