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

  it("shows a Continue on WhatsApp button, with the question filled in, when SAATHI hands over", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      sse({ type: "text", text: "The team can confirm that." }, { type: "handoff" }, { type: "done" }),
    );
    open();
    ask("Is Studio X free on 12 Feb?");
    const link = (await screen.findByText("Continue on WhatsApp")).closest("a")!;
    const url = new URL(link.getAttribute("href")!);
    expect(url.origin + url.pathname).toBe("https://wa.me/917310815050");
    expect(url.searchParams.get("text")).toContain("Is Studio X free on 12 Feb?");
    const saved = JSON.parse(window.localStorage.getItem("shaadisetu.saathi.history")!);
    expect(saved.at(-1).handoff).toBe(true);
  });

  it("never shows the raw marker, even if it leaks into the text", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      sse({ type: "text", text: "Ask the team.\n[[WHATSAPP]]" }, { type: "done" }),
    );
    open();
    ask("hi");
    await screen.findByText("Ask the team.");
    expect(screen.queryByText(/\[\[WHATSAPP/)).toBeNull();
    expect(screen.getByText("Continue on WhatsApp")).toBeTruthy();
  });

  it.each([
    ["a server failure event", () => sse({ type: "error", message: "SAATHI can't answer right now." })],
    [
      "an HTTP error",
      () => new Response(JSON.stringify({ error: "SAATHI has reached its limit for today." }), { status: 429 }),
    ],
  ])("offers WhatsApp on %s", async (_n, make) => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(make());
    open();
    ask("need a caterer");
    expect(await screen.findByText("Continue on WhatsApp")).toBeTruthy();
    expect(screen.getByRole("alert")).toBeTruthy();
  });

  it("offers WhatsApp when the network is down", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
    open();
    ask("hello");
    expect(await screen.findByText(/couldn't reach SAATHI/)).toBeTruthy();
    expect(screen.getByText("Continue on WhatsApp")).toBeTruthy();
  });

  it("renders on-site links as links, and refuses javascript: links", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      sse(
        { type: "text", text: "Try [Budget planner](/plan/budget) or [bad](javascript:alert(1)) or [x](//evil.com)." },
        { type: "done" },
      ),
    );
    open();
    ask("budget?");
    const link = await screen.findByText("Budget planner");
    expect(link.closest("a")!.getAttribute("href")).toBe("/plan/budget");
    expect(screen.getByText("bad").closest("a")).toBeNull();
    expect(screen.getByText("x").closest("a")).toBeNull();
  });

  it("closes the panel when an on-site link is followed, so the page is visible on a phone", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(sse({ type: "text", text: "See [Plan](/plan)." }, { type: "done" }));
    open();
    ask("plan?");
    fireEvent.click(await screen.findByText("Plan"));
    expect(screen.queryByPlaceholderText(/Ask about budgets/)).toBeNull();
  });

  it("restores history and the handoff button after a reload", () => {
    window.localStorage.setItem(
      "shaadisetu.saathi.history",
      JSON.stringify([
        { role: "user", content: "refund?" },
        { role: "assistant", content: "Ask the team.", handoff: true },
      ]),
    );
    open();
    expect(screen.getByText("Ask the team.")).toBeTruthy();
    expect(screen.getByText("Continue on WhatsApp")).toBeTruthy();
  });
});
