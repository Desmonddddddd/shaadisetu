// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const stream = vi.hoisted(() => vi.fn());
vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    messages = { stream };
  },
}));
const takeAiBudget = vi.hoisted(() => vi.fn(() => true));
vi.mock("@/lib/ai", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/ai")>()),
  takeAiBudget,
}));
const runSaathiTool = vi.hoisted(() => vi.fn());
vi.mock("@/lib/saathi-tools", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/saathi-tools")>()),
  runSaathiTool,
}));
vi.stubEnv("ANTHROPIC_API_KEY", "test-key");

import { POST } from "./route";

let n = 0;
const call = (messages: unknown) =>
  POST(
    new Request("http://x/api/saathi", {
      method: "POST",
      headers: { "x-forwarded-for": `9.9.${Math.floor(++n / 250)}.${n % 250}` },
      body: JSON.stringify({ messages }),
    }),
  );
const turn = (i: number) => ({ role: i % 2 === 0 ? "user" : "assistant", content: `message ${i}` });

// Helpers that build the raw events the SDK stream yields.
const fakeStream = (events: object[]) => ({
  abort: vi.fn(),
  async *[Symbol.asyncIterator]() {
    for (const e of events) yield e;
  },
});
const failingStream = (err: unknown) => ({
  abort: vi.fn(),
  // eslint-disable-next-line require-yield
  async *[Symbol.asyncIterator]() {
    throw err;
  },
});
const textReply = (...chunks: string[]) => [
  { type: "message_start", message: { usage: { input_tokens: 10 } } },
  { type: "content_block_start", index: 0, content_block: { type: "text" } },
  ...chunks.map((text) => ({ type: "content_block_delta", index: 0, delta: { type: "text_delta", text } })),
  { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 5 } },
];
const toolReply = () => [
  { type: "message_start", message: { usage: { input_tokens: 10 } } },
  { type: "content_block_start", index: 0, content_block: { type: "tool_use", id: "tu_1", name: "search_vendors" } },
  { type: "content_block_delta", index: 0, delta: { type: "input_json_delta", partial_json: '{"city":"Jaipur",' } },
  { type: "content_block_delta", index: 0, delta: { type: "input_json_delta", partial_json: '"category":"photography"}' } },
  { type: "message_delta", delta: { stop_reason: "tool_use" }, usage: { output_tokens: 5 } },
];

async function events(res: Response) {
  const text = await res.text();
  return text
    .split("\n\n")
    .filter((l) => l.startsWith("data:"))
    .map((l) => JSON.parse(l.slice(5)));
}
const joined = (evs: { type: string; text?: string }[]) =>
  evs.filter((e) => e.type === "text").map((e) => e.text).join("");

let errorLog: { mock: { calls: unknown[][] }; mockClear(): void };
beforeEach(() => {
  vi.clearAllMocks();
  takeAiBudget.mockReturnValue(true);
  stream.mockReturnValue(fakeStream(textReply("Hello")));
  runSaathiTool.mockResolvedValue({ content: '{"vendors":[]}' });
  errorLog = vi.spyOn(console, "error").mockImplementation(() => {}) as unknown as typeof errorLog;
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe("POST /api/saathi", () => {
  it("sends at most the last 10 turns, starting with a user turn, with tools and the current model", async () => {
    const res = await call(Array.from({ length: 21 }, (_, i) => turn(i)));
    expect(res.status).toBe(200);
    await res.text();
    const [params, options] = stream.mock.calls[0];
    expect(params.messages).toHaveLength(9);
    expect(params.messages[0].role).toBe("user");
    expect(params.messages.at(-1).content).toBe("message 20");
    expect(params.model).toBe("claude-sonnet-5-5");
    expect(params.max_tokens).toBe(1024);
    expect(params.tools[0].name).toBe("search_vendors");
    expect(options.signal).toBeInstanceOf(AbortSignal);
  });

  it("cuts oversized assistant turns, which a caller could forge", async () => {
    await (await call([
      { role: "user", content: "hi" },
      { role: "assistant", content: "x".repeat(8000) },
      { role: "user", content: "and?" },
    ])).text();
    expect(stream.mock.calls[0][0].messages[1].content).toHaveLength(4000);
  });

  it.each([
    ["a user message over 1000 characters", [{ role: "user", content: "x".repeat(1001) }]],
    ["a conversation that ends on an assistant turn", [turn(0), turn(1)]],
  ])("rejects %s", async (_name, messages) => {
    expect((await call(messages)).status).toBe(400);
    expect(stream).not.toHaveBeenCalled();
  });

  it("streams text and finishes with done", async () => {
    stream.mockReturnValue(fakeStream(textReply("Namaste, ", "welcome!")));
    const evs = await events(await call([turn(0)]));
    expect(joined(evs)).toBe("Namaste, welcome!");
    expect(evs.at(-1)).toEqual({ type: "done" });
    expect(evs.some((e) => e.type === "error" || e.type === "handoff")).toBe(false);
  });

  it("runs a tool, feeds the result back and streams the final answer", async () => {
    runSaathiTool.mockResolvedValue({ content: '{"count":1}' });
    stream
      .mockReturnValueOnce(fakeStream(toolReply()))
      .mockReturnValueOnce(fakeStream(textReply("Here are sample listings.")));
    const evs = await events(await call([turn(0)]));
    expect(runSaathiTool).toHaveBeenCalledWith("search_vendors", { city: "Jaipur", category: "photography" });
    expect(stream).toHaveBeenCalledTimes(2);
    const second = stream.mock.calls[1][0].messages;
    expect(second.at(-2).content[0]).toMatchObject({ type: "tool_use", id: "tu_1", input: { city: "Jaipur", category: "photography" } });
    expect(second.at(-1).content[0]).toMatchObject({ type: "tool_result", tool_use_id: "tu_1" });
    expect(joined(evs)).toBe("Here are sample listings.");
    expect(evs.at(-1)).toEqual({ type: "done" });
  });

  it("stops after three tool rounds and forces a final answer without tools", async () => {
    stream.mockImplementation(() => fakeStream(toolReply()));
    stream.mockReturnValueOnce(fakeStream(toolReply()));
    stream.mockReturnValueOnce(fakeStream(toolReply()));
    stream.mockReturnValueOnce(fakeStream(toolReply()));
    stream.mockReturnValueOnce(fakeStream(textReply("Final answer")));
    const evs = await events(await call([turn(0)]));
    expect(runSaathiTool).toHaveBeenCalledTimes(3);
    expect(stream).toHaveBeenCalledTimes(4);
    expect(stream.mock.calls[3][0].tools).toBeUndefined();
    expect(joined(evs)).toBe("Final answer");
  });

  it("turns the handoff marker into a handoff event and never shows it, even split across chunks", async () => {
    stream.mockReturnValue(fakeStream(textReply("The team can help.\n[[WHATS", "APP]]")));
    const evs = await events(await call([turn(0)]));
    expect(joined(evs)).toBe("The team can help.\n");
    expect(joined(evs)).not.toContain("[[");
    expect(evs.map((e) => e.type)).toContain("handoff");
    expect(evs.at(-1)).toEqual({ type: "done" });
  });

  it("does not swallow an ordinary square bracket", async () => {
    stream.mockReturnValue(fakeStream(textReply("Item [1] and [")));
    const evs = await events(await call([turn(0)]));
    expect(joined(evs)).toBe("Item [1] and [");
  });

  it.each([
    ["a rejected key (401)", { status: 401, name: "AuthenticationError" }, "saathi_api_key_rejected", "key_rejected"],
    ["a rate limit (429)", { status: 429 }, "saathi_ai_error", "rate_limited"],
    ["an overloaded service (529)", { status: 529 }, "saathi_ai_error", "overloaded"],
    ["a server error (500)", { status: 500 }, "saathi_ai_error", "overloaded"],
    ["a rejected request (400)", { status: 400 }, "saathi_ai_error", "bad_request"],
    ["an unknown failure", new Error("boom"), "saathi_ai_error", "other"],
  ])("handles %s with a friendly message, a handoff and a clear operator log", async (_n, err, event, kind) => {
    stream.mockReturnValue(failingStream(err));
    const evs = await events(await call([turn(0)]));
    const error = evs.find((e) => e.type === "error");
    expect(error.handoff).toBe(true);
    expect(error.message).toMatch(/WhatsApp/);
    expect(error.message).not.toMatch(/key|401|api/i);
    const logged = errorLog.mock.calls.map((c) => String(c[0])).find((l) => l.includes(event));
    expect(logged).toBeTruthy();
    expect(JSON.parse(logged!)).toMatchObject({ kind });
    expect(logged).not.toContain("test-key");
  });

  it("says 'key rejected' only for authentication failures", async () => {
    stream.mockReturnValue(failingStream({ status: 401 }));
    await (await call([turn(0)])).text();
    const log = errorLog.mock.calls.map((c) => String(c[0])).join("\n");
    expect(log).toContain("ANTHROPIC_API_KEY");
    stream.mockReturnValue(failingStream({ status: 500 }));
    errorLog.mockClear();
    await (await call([turn(0)])).text();
    expect(errorLog.mock.calls.map((c) => String(c[0])).join("\n")).not.toContain("rejected ANTHROPIC_API_KEY");
  });

  it("falls back to WhatsApp when the model returns nothing", async () => {
    stream.mockReturnValue(fakeStream([{ type: "message_delta", delta: { stop_reason: "end_turn" }, usage: {} }]));
    const evs = await events(await call([turn(0)]));
    expect(evs.find((e) => e.type === "error")?.handoff).toBe(true);
  });

  it("falls back to WhatsApp on a refusal", async () => {
    stream.mockReturnValue(fakeStream([...textReply("x").slice(0, 3), { type: "message_delta", delta: { stop_reason: "refusal" }, usage: {} }]));
    const evs = await events(await call([turn(0)]));
    expect(evs.find((e) => e.type === "error")?.handoff).toBe(true);
  });

  it("answers 503 with a handoff and an operator log when no key is set", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const res = await call([turn(0)]);
    vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
    expect(res.status).toBe(503);
    expect((await res.json()).handoff).toBe(true);
    expect(errorLog.mock.calls.some((c) => String(c[0]).includes("saathi_no_api_key"))).toBe(true);
    expect(stream).not.toHaveBeenCalled();
  });

  it("stops at 429 with a handoff, without calling the model, when the daily budget is gone", async () => {
    takeAiBudget.mockReturnValue(false);
    const res = await call([turn(0)]);
    expect(res.status).toBe(429);
    expect((await res.json()).handoff).toBe(true);
    expect(stream).not.toHaveBeenCalled();
  });

  it("rate-limits one address to 20 messages per 5 minutes, with a handoff", async () => {
    const ip = { "x-forwarded-for": "7.7.7.7" };
    const send = () =>
      POST(new Request("http://x/api/saathi", { method: "POST", headers: ip, body: JSON.stringify({ messages: [turn(0)] }) }));
    let last: Response | undefined;
    for (let i = 0; i < 21; i++) {
      last = await send();
      if (last.status === 200) await last.text();
    }
    expect(last!.status).toBe(429);
    expect((await last!.json()).handoff).toBe(true);
  });
});
