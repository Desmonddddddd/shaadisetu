// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const stream = vi.hoisted(() => vi.fn());
vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    messages = { stream };
  },
}));
vi.mock("@/lib/prokerala", () => ({ getGunaMilan: vi.fn(async () => ({ total: 20 })) }));
vi.mock("@/lib/astro-narrative", () => ({
  KUNDLI_MATCH_SYSTEM: "system",
  buildMatchPrompt: () => "prompt",
}));
const takeAiBudget = vi.hoisted(() => vi.fn(() => true));
vi.mock("@/lib/ai", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/ai")>()),
  takeAiBudget,
}));
vi.mock("@/lib/features", () => ({ FEATURES: { kundli: true, discover: true, stories: true } }));
vi.stubEnv("ANTHROPIC_API_KEY", "test-key");

import { POST } from "./route";

const person = (name: string) => ({ name, dob: "1995-01-01", tob: "10:00", place: "Delhi" });
const call = () =>
  POST(
    new Request("http://x/api/astro/match", {
      method: "POST",
      headers: { "x-forwarded-for": "8.8.8.8" },
      body: JSON.stringify({ boy: person("Arjun"), girl: person("Bhavna"), narrative: true }),
    }),
  );

beforeEach(() => {
  vi.clearAllMocks();
  stream.mockReturnValue({ abort: vi.fn(), async *[Symbol.asyncIterator]() {} });
});

describe("POST /api/astro/match narrative", () => {
  it("still returns the chart, without the story, once the daily budget is gone", async () => {
    takeAiBudget.mockReturnValue(false);
    const res = await call();
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, narrativeUnavailable: true });
    expect(stream).not.toHaveBeenCalled();
  });

  it("passes the request signal to the model call", async () => {
    takeAiBudget.mockReturnValue(true);
    const res = await call();
    expect(res.status).toBe(200);
    await res.text();
    expect(stream.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
  });
});
