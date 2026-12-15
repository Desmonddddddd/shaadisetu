import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

vi.mock("@/hooks/useBackdropTone", () => ({ useBackdropTone: () => "light" }));

import SaathiChat from "./SaathiChat";

const sse = (...events: object[]) =>
  new Response(events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join(""), {
    headers: { "Content-Type": "text/event-stream" },
  });

function open() {
  render(<SaathiChat />);
  fireEvent.click(screen.getByLabelText("Open SAATHI"));
}
function ask(text: string) {
  fireEvent.change(screen.getByPlaceholderText(/Ask about budgets/), { target: { value: text } });
  fireEvent.click(screen.getByText("Send"));
}

beforeEach(() => window.localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("SaathiChat", () => {
  it("shows the server's error message and keeps no empty reply", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      sse({ type: "error", message: "SAATHI lost the thread." }),
    );
    open();
    ask("hello");
    expect(await screen.findByText("SAATHI lost the thread.")).toBeTruthy();
    const saved = JSON.parse(window.localStorage.getItem("shaadisetu.saathi.history")!);
    expect(saved.every((m: { content: string }) => m.content.trim() !== "")).toBe(true);
    expect(saved.at(-1)).toEqual({ role: "user", content: "hello" });
  });

  it("shows an error, and saves nothing, when the stream carries no text", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(sse({ type: "done" }));
    open();
    ask("hello");
    await waitFor(() => expect(screen.getByText(/no reply|empty/i)).toBeTruthy());
    const saved = JSON.parse(window.localStorage.getItem("shaadisetu.saathi.history")!);
    expect(saved.at(-1).role).toBe("user");
  });

  it("drops empty turns from old saved chats before sending", async () => {
    window.localStorage.setItem(
      "shaadisetu.saathi.history",
      JSON.stringify([
        { role: "user", content: "first" },
        { role: "assistant", content: "" },
        { role: "user", content: "second" },
      ]),
    );
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(sse({ type: "text", text: "ok" }, { type: "done" }));
    open();
    ask("third");
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const sent = JSON.parse((fetchMock.mock.calls[0][1] as RequestInit).body as string).messages;
    expect(sent.map((m: { content: string }) => m.content)).toEqual(["first", "second", "third"]);
  });

  it("sends only the last 10 turns and limits the box to 1000 characters", async () => {
    window.localStorage.setItem(
      "shaadisetu.saathi.history",
      JSON.stringify(
        Array.from({ length: 30 }, (_, i) => ({
          role: i % 2 === 0 ? "user" : "assistant",
          content: `m${i}`,
        })),
      ),
    );
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(sse({ type: "text", text: "ok" }, { type: "done" }));
    open();
    expect(screen.getByPlaceholderText(/Ask about budgets/).getAttribute("maxlength")).toBe("1000");
    ask("last");
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const sent = JSON.parse((fetchMock.mock.calls[0][1] as RequestInit).body as string).messages;
    expect(sent.length).toBeLessThanOrEqual(10);
    expect(sent[0].role).toBe("user");
    expect(sent.at(-1).content).toBe("last");
  });
});
