// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { updateRehearsal } from "@/app/actions/rehearsals";
import { EditRehearsalModal } from "./EditRehearsalModal";

vi.mock("@/app/actions/rehearsals", () => ({ updateRehearsal: vi.fn(async () => ({ success: true })) }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

const date = new Date(2030, 0, 5, 18, 0).getTime();
const votingEndsAt = new Date(2030, 0, 2, 18, 0).getTime();
const props = { isOpen: true, onClose: vi.fn(), onSuccess: vi.fn() };
const vote = (title: string, notes: string) => (
  <EditRehearsalModal {...props} rehearsal={{ id: "r", title, date, notes }} voting={{ votingEndsAt, songSelectionCount: 3 }} />
);

describe("editing an open vote while others vote", () => {
  it("keeps what you typed, follows the other fields and saves both", async () => {
    const { rerender } = render(vote("January vote", "Bring amps"));
    const title = screen.getByDisplayValue("January vote");
    await userEvent.clear(title);
    await userEvent.type(title, "February");
    // A live update replaces the props, here with notes changed by someone else.
    rerender(vote("January vote", "Bring cables"));
    await userEvent.type(title, " vote");
    expect(screen.getByDisplayValue("February vote")).toBe(title);
    expect(screen.getByDisplayValue("Bring cables")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: /save/i }));
    expect(updateRehearsal).toHaveBeenCalledWith("r", "February vote", date, "Bring cables", { votingEndsAt, songSelectionCount: 3 });
  });

  it("starts again from the saved values when reopened", async () => {
    const { rerender } = render(vote("January vote", ""));
    await userEvent.type(screen.getByDisplayValue("January vote"), "!");
    rerender(<EditRehearsalModal {...props} isOpen={false} rehearsal={{ id: "r", title: "January vote", date, notes: "" }} />);
    rerender(vote("January vote", ""));
    expect(screen.getByDisplayValue("January vote")).toBeTruthy();
  });
});
