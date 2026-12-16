// Shared guard rails for every endpoint that spends Anthropic credit.
// The limits live in memory, so they are per server instance and reset on a
// cold start. The hard ceiling is the spend limit in the Anthropic Console.
import { rateLimit, getClientIp } from "./rateLimit";

// Sonnet 5.5 is the current Sonnet: fast and inexpensive for a chat widget, with tool use.
// claude-opus-4-7 could not be checked without a live key, so it was replaced.
export const AI_MODEL = "claude-sonnet-5-5";
export const AI_MAX_TOKENS = 1024;
export const AI_IP_DAILY_LIMIT = 60;
export const AI_DAILY_LIMIT = 500;
export const AI_TIMEOUT_MS = 55_000;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Call once, immediately before a model request. */
export function takeAiBudget(request: Request): boolean {
  // Per address first, so a blocked caller cannot use up the shared cap.
  return (
    rateLimit(`${getClientIp(request)}:ai-day`, AI_IP_DAILY_LIMIT, DAY_MS).allowed &&
    rateLimit("ai-day:all", AI_DAILY_LIMIT, DAY_MS).allowed
  );
}

export interface AiUsage {
  input_tokens?: number | null;
  output_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
}

/** One line per model call. Never log prompts, replies or caller details. */
export function logAiUsage(
  endpoint: string,
  outcome: "ok" | "empty" | "aborted" | "error",
  stopReason: string | null,
  usage: AiUsage,
): void {
  console.log(
    JSON.stringify({
      event: "ai_usage",
      endpoint,
      model: AI_MODEL,
      outcome,
      stop_reason: stopReason,
      input_tokens: usage.input_tokens ?? 0,
      output_tokens: usage.output_tokens ?? 0,
      cache_creation_input_tokens: usage.cache_creation_input_tokens ?? 0,
      cache_read_input_tokens: usage.cache_read_input_tokens ?? 0,
    }),
  );
}

interface StreamEvent {
  type: string;
  message?: { usage?: AiUsage };
  delta?: { type?: string; text?: string; stop_reason?: string | null };
  usage?: AiUsage;
}

/** Turns a model stream into the app's server-sent events. */
export function streamToSse(options: {
  stream: AsyncIterable<unknown> & { abort(): void };
  endpoint: string;
  request: Request;
  errorMessage: string;
  /** Sent before the first token. */
  first?: object;
}): Response {
  const { stream, endpoint, request, errorMessage, first } = options;
  const encoder = new TextEncoder();
  let cancelled = false;

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (data: object) => {
        if (!cancelled) controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };
      let usage: AiUsage = {};
      let stopReason: string | null = null;
      let sentText = false;
      let failed = false;
      try {
        if (first) send(first);
        for await (const raw of stream) {
          const event = raw as StreamEvent;
          if (event.type === "message_start") usage = { ...event.message?.usage };
          if (event.type === "message_delta") {
            usage = { ...usage, output_tokens: event.usage?.output_tokens };
            stopReason = event.delta?.stop_reason ?? stopReason;
          }
          if (event.type === "content_block_delta" && event.delta?.type === "text_delta" && event.delta.text) {
            sentText = true;
            send({ type: "text", text: event.delta.text });
          }
        }
        if (!sentText || stopReason === "refusal") send({ type: "error", message: errorMessage });
        else send({ type: "done" });
      } catch (e) {
        failed = true;
        if (!cancelled && !request.signal.aborted) {
          console.error(`[${endpoint}] stream error`, e);
          send({ type: "error", message: errorMessage });
        }
      }
      const aborted = cancelled || request.signal.aborted;
      logAiUsage(endpoint, aborted ? "aborted" : failed ? "error" : sentText ? "ok" : "empty", stopReason, usage);
      if (!cancelled) controller.close();
    },
    cancel() {
      cancelled = true;
      stream.abort();
    },
  });

  return new Response(body, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
