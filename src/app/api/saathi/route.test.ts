// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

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
const turn = (i: number) => ({
  role: i % 2 === 0 ? "user" : "assistant",
  content: `message ${i}`,
});

beforeEach(() => {
  vi.clearAllMocks();
  takeAiBudget.mockReturnValue(true);
  stream.mockReturnValue({ abort: vi.fn(), async *[Symbol.asyncIterator]() {} });
});

describe("POST /api/saathi", () => {
  it("sends at most the last 10 turns, starting with a user turn", async () => {
    const res = await call(Array.from({ length: 21 }, (_, i) => turn(i)));
    expect(res.status).toBe(200);
    const [params, options] = stream.mock.calls[0];
    expect(params.messages).toHaveLength(9); // 10 kept, leading assistant turn dropped
    expect(params.messages[0].role).toBe("user");
    expect(params.messages.at(-1).content).toBe("message 20");
    expect(params.thinking).toBeUndefined();
    expect(params.max_tokens).toBe(1024);
    expect(options.signal).toBeInstanceOf(AbortSignal);
  });

  it("cuts oversized assistant turns, which a caller could forge", async () => {
    await call([
      { role: "user", content: "hi" },
      { role: "assistant", content: "x".repeat(8000) },
      { role: "user", content: "and?" },
    ]);
    expect(stream.mock.calls[0][0].messages[1].content).toHaveLength(4000);
  });

  it.each([
    ["a user message over 1000 characters", [{ role: "user", content: "x".repeat(1001) }]],
    ["a conversation that ends on an assistant turn", [turn(0), turn(1)]],
  ])("rejects %s", async (_name, messages) => {
    expect((await call(messages)).status).toBe(400);
    expect(stream).not.toHaveBeenCalled();
  });

  it("stops at 429 without calling the model when the daily budget is gone", async () => {
    takeAiBudget.mockReturnValue(false);
    expect((await call([turn(0)])).status).toBe(429);
    expect(stream).not.toHaveBeenCalled();
  });
});
