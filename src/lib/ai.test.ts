// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { rateLimit } from "./rateLimit";
import { takeAiBudget, streamToSse, AI_IP_DAILY_LIMIT, AI_DAILY_LIMIT } from "./ai";

const req = (ip: string, signal?: AbortSignal) =>
  new Request("http://x/api", { headers: { "x-forwarded-for": ip }, signal });

function fakeStream(events: object[]) {
  return {
    abort: vi.fn(),
    async *[Symbol.asyncIterator]() {
      yield* events;
    },
  };
}
const start = { type: "message_start", message: { usage: { input_tokens: 12, cache_read_input_tokens: 5, output_tokens: 1 } } };
const delta = (text: string) => ({ type: "content_block_delta", delta: { type: "text_delta", text } });
const stop = (stop_reason: string) => ({ type: "message_delta", delta: { stop_reason }, usage: { output_tokens: 7 } });

const read = (res: Response) => res.text();
let log: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  log = vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("rateLimit", () => {
  it("keeps a day-long window after hours of silence", () => {
    vi.useFakeTimers({ now: new Date("2030-01-01T00:00:00Z") });
    const day = 24 * 60 * 60 * 1000;
    expect(rateLimit("slow", 1, day).allowed).toBe(true);
    vi.advanceTimersByTime(3 * 60 * 60 * 1000);
    rateLimit("other", 1, 1000); // triggers the sweep
    expect(rateLimit("slow", 1, day).allowed).toBe(false);
  });
});

describe("takeAiBudget", () => {
  it("caps one address per day, then everyone together", () => {
    for (let i = 0; i < AI_IP_DAILY_LIMIT; i++) expect(takeAiBudget(req("1.1.1.1"))).toBe(true);
    expect(takeAiBudget(req("1.1.1.1"))).toBe(false);

    let used = AI_IP_DAILY_LIMIT;
    for (let i = 0; used < AI_DAILY_LIMIT; i++, used++) {
      expect(takeAiBudget(req(`10.0.${Math.floor(i / 250)}.${i % 250}`))).toBe(true);
    }
    expect(takeAiBudget(req("2.2.2.2"))).toBe(false);
  });
});

describe("streamToSse", () => {
  it("relays text and logs token usage without any content", async () => {
    const res = streamToSse({
      stream: fakeStream([start, delta("secret reply"), stop("end_turn")]),
      endpoint: "saathi",
      request: req("3.3.3.3"),
      errorMessage: "nope",
    });
    const body = await read(res);
    expect(body).toContain('"text":"secret reply"');
    expect(body).toContain('"type":"done"');
    const line = log.mock.calls[0][0] as string;
    expect(JSON.parse(line)).toMatchObject({
      event: "ai_usage",
      endpoint: "saathi",
      outcome: "ok",
      stop_reason: "end_turn",
      input_tokens: 12,
      cache_read_input_tokens: 5,
      output_tokens: 7,
    });
    expect(line).not.toContain("secret");
  });

  it.each(["refusal", "max_tokens"])("sends an error, not an empty reply, on %s", async (reason) => {
    const res = streamToSse({
      stream: fakeStream([start, stop(reason)]),
      endpoint: "saathi",
      request: req("3.3.3.3"),
      errorMessage: "nope",
    });
    const body = await read(res);
    expect(body).toContain('"type":"error"');
    expect(body).not.toContain('"type":"done"');
  });

  it("aborts the model call when the reader goes away", async () => {
    const stream = fakeStream([start, delta("a"), delta("b")]);
    const res = streamToSse({ stream, endpoint: "saathi", request: req("3.3.3.3"), errorMessage: "nope" });
    await res.body!.cancel();
    expect(stream.abort).toHaveBeenCalled();
  });
});
