// SAATHI's model loop: streams text to the browser as server-sent events,
// runs up to three rounds of tool calls, strips the WhatsApp handoff marker,
// and turns every failure into a message plus a WhatsApp handoff.
import type Anthropic from "@anthropic-ai/sdk";
import { AI_MAX_TOKENS, AI_MODEL, AI_TIMEOUT_MS, logAiUsage, type AiUsage } from "./ai";
import { runSaathiTool, SAATHI_TOOLS } from "./saathi-tools";
import { WHATSAPP_MARKER } from "./whatsapp";

export const SAATHI_MAX_TOOL_ROUNDS = 3;
const ENDPOINT = "saathi";

export type AiFailureKind =
  | "key_rejected"
  | "rate_limited"
  | "overloaded"
  | "timeout"
  | "bad_request"
  | "other";

/** Classifies an SDK error without reading anything from it that could hold secrets. */
export function classifyAiError(e: unknown, timedOut = false): { kind: AiFailureKind; status?: number } {
  if (timedOut) return { kind: "timeout" };
  const err = e as { status?: number; name?: string } | null;
  const status = typeof err?.status === "number" ? err.status : undefined;
  if (status === 401 || status === 403) return { kind: "key_rejected", status };
  if (status === 429) return { kind: "rate_limited", status };
  if (status === 529 || (status !== undefined && status >= 500)) return { kind: "overloaded", status };
  if (status === 400 || status === 404 || status === 422) return { kind: "bad_request", status };
  if (err?.name === "APIConnectionTimeoutError") return { kind: "timeout" };
  return { kind: "other", status };
}

/** One operator-visible line per failure. No secrets, prompts or visitor details. */
export function logAiFailure(failure: { kind: AiFailureKind; status?: number }, requestId?: string): void {
  const hints: Record<AiFailureKind, string> = {
    key_rejected:
      "Anthropic rejected ANTHROPIC_API_KEY. Create a new key in the Anthropic Console, set it in the Vercel production env and redeploy.",
    rate_limited: "Anthropic rate limit or spend limit reached. Check limits in the Anthropic Console.",
    overloaded: "Anthropic is overloaded or erroring. Usually temporary.",
    timeout: "The model call timed out.",
    bad_request: "Anthropic rejected the request (model id or parameters). Check AI_MODEL in src/lib/ai.ts.",
    other: "Unexpected error while calling Anthropic.",
  };
  console.error(
    JSON.stringify({
      event: failure.kind === "key_rejected" ? "saathi_api_key_rejected" : "saathi_ai_error",
      kind: failure.kind,
      status: failure.status ?? null,
      request_id: requestId ?? null,
      hint: hints[failure.kind],
    }),
  );
}

/** What the visitor sees. Never mentions keys or internals. */
export function failureMessage(kind: AiFailureKind): string {
  if (kind === "rate_limited" || kind === "overloaded") {
    return "SAATHI is very busy right now. The ShaadiSetu team can help you straight away on WhatsApp.";
  }
  return "SAATHI can't answer right now. The ShaadiSetu team will be happy to help you directly on WhatsApp.";
}

/** Holds back text that might be the start of the handoff marker. */
export class MarkerFilter {
  private pending = "";
  handoff = false;

  /** Returns the text that is safe to show. */
  push(text: string): string {
    this.pending += text;
    if (this.pending.includes(WHATSAPP_MARKER)) {
      this.handoff = true;
      this.pending = this.pending.split(WHATSAPP_MARKER).join("");
    }
    // Hold back the longest tail that could still become the marker.
    for (let len = Math.min(this.pending.length, WHATSAPP_MARKER.length - 1); len > 0; len--) {
      if (WHATSAPP_MARKER.startsWith(this.pending.slice(-len))) {
        const out = this.pending.slice(0, -len);
        this.pending = this.pending.slice(-len);
        return out;
      }
    }
    const out = this.pending;
    this.pending = "";
    return out;
  }

  /** Whatever was held back (a "[" that never became the marker). */
  flush(): string {
    const out = this.pending;
    this.pending = "";
    return out;
  }
}

interface Block {
  type: "text" | "tool_use";
  text: string;
  id?: string;
  name?: string;
  json: string;
}

interface StreamEvent {
  type: string;
  index?: number;
  message?: { usage?: AiUsage };
  content_block?: { type?: string; id?: string; name?: string };
  delta?: { type?: string; text?: string; partial_json?: string; stop_reason?: string | null };
  usage?: AiUsage;
}

type StreamLike = AsyncIterable<unknown> & { abort(): void };

function parseJson(s: string): unknown {
  if (!s.trim()) return {};
  try {
    return JSON.parse(s);
  } catch {
    return {};
  }
}

export function runSaathiChat(options: {
  client: Anthropic;
  system: Anthropic.TextBlockParam[];
  messages: Anthropic.MessageParam[];
  request: Request;
}): Response {
  const { client, system, request } = options;
  const encoder = new TextEncoder();
  const aborter = new AbortController();
  const timeout = AbortSignal.timeout(AI_TIMEOUT_MS);
  const signal = AbortSignal.any([request.signal, timeout, aborter.signal]);
  let cancelled = false;
  let current: StreamLike | null = null;

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (data: object) => {
        if (!cancelled) controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };
      const filter = new MarkerFilter();
      const totals: AiUsage = {};
      let stopReason: string | null = null;
      let sentText = false;
      let failed = false;
      const convo: Anthropic.MessageParam[] = [...options.messages];

      const emit = (text: string) => {
        if (!text) return;
        sentText = true;
        send({ type: "text", text });
      };
      const addUsage = (u: AiUsage) => {
        for (const k of ["input_tokens", "output_tokens", "cache_creation_input_tokens", "cache_read_input_tokens"] as const) {
          totals[k] = (totals[k] ?? 0) + (u[k] ?? 0);
        }
      };

      try {
        for (let round = 0; ; round++) {
          const useTools = round < SAATHI_MAX_TOOL_ROUNDS;
          // Sonnet 5.5 cannot switch thinking off with "disabled"; between_tools keeps chat replies
          // quick. The installed SDK types predate it, hence the cast.
          const params = {
            model: AI_MODEL,
            max_tokens: AI_MAX_TOKENS,
            system,
            messages: convo,
            thinking: { type: "between_tools" },
            ...(useTools ? { tools: SAATHI_TOOLS } : {}),
          } as unknown as Anthropic.MessageStreamParams;
          const stream = client.messages.stream(params, { signal }) as unknown as StreamLike;
          current = stream;

          const blocks = new Map<number, Block>();
          let roundUsage: AiUsage = {};
          let roundStop: string | null = null;
          let firstText = true;

          for await (const raw of stream) {
            const ev = raw as StreamEvent;
            if (ev.type === "message_start") roundUsage = { ...ev.message?.usage };
            else if (ev.type === "message_delta") {
              roundUsage = { ...roundUsage, output_tokens: ev.usage?.output_tokens };
              roundStop = ev.delta?.stop_reason ?? roundStop;
            } else if (ev.type === "content_block_start" && ev.index !== undefined) {
              const t = ev.content_block?.type;
              if (t === "text" || t === "tool_use") {
                blocks.set(ev.index, { type: t, text: "", id: ev.content_block?.id, name: ev.content_block?.name, json: "" });
              }
            } else if (ev.type === "content_block_delta" && ev.index !== undefined) {
              const b = blocks.get(ev.index);
              if (!b) continue;
              if (ev.delta?.type === "text_delta" && ev.delta.text) {
                b.text += ev.delta.text;
                // Keep paragraphs apart when text resumes after a tool call.
                if (firstText && round > 0 && sentText) emit("\n\n");
                firstText = false;
                emit(filter.push(ev.delta.text));
              } else if (ev.delta?.type === "input_json_delta") {
                b.json += ev.delta.partial_json ?? "";
              }
            }
          }
          addUsage(roundUsage);
          stopReason = roundStop;

          const toolUses = [...blocks.values()].filter((b) => b.type === "tool_use");
          if (roundStop !== "tool_use" || toolUses.length === 0 || !useTools) break;

          const assistantContent: Anthropic.ContentBlockParam[] = [...blocks.values()].map((b) =>
            b.type === "text"
              ? { type: "text", text: b.text }
              : { type: "tool_use", id: b.id!, name: b.name!, input: parseJson(b.json) },
          );
          const results: Anthropic.ToolResultBlockParam[] = [];
          for (const b of toolUses) {
            const r = await runSaathiTool(b.name!, parseJson(b.json));
            results.push({ type: "tool_result", tool_use_id: b.id!, content: r.content, is_error: r.isError || undefined });
          }
          convo.push({ role: "assistant", content: assistantContent }, { role: "user", content: results });
        }

        emit(filter.flush());
        if (filter.handoff && !sentText) emit("This one is best handled by the ShaadiSetu team directly.");
        if (stopReason === "refusal" || !sentText) {
          failed = true;
          logAiFailure({ kind: "other" });
          send({ type: "error", message: failureMessage("other"), handoff: true });
        } else {
          if (filter.handoff) send({ type: "handoff" });
          send({ type: "done" });
        }
      } catch (e) {
        failed = true;
        if (!(cancelled || request.signal.aborted)) {
          const failure = classifyAiError(e, timeout.aborted);
          logAiFailure(failure, (e as { requestID?: string })?.requestID);
          send({ type: "error", message: failureMessage(failure.kind), handoff: true });
        }
      }
      const aborted = cancelled || request.signal.aborted;
      logAiUsage(ENDPOINT, aborted ? "aborted" : failed ? "error" : sentText ? "ok" : "empty", stopReason, totals);
      if (!cancelled) controller.close();
    },
    cancel() {
      cancelled = true;
      aborter.abort();
      current?.abort();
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
