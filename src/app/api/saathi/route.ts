import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { takeAiBudget } from "@/lib/ai";
import { runSaathiChat } from "@/lib/saathi-chat";
import {
  SAATHI_MAX_ASSISTANT_CHARS,
  SAATHI_MAX_USER_CHARS,
  trimSaathiHistory,
} from "@/lib/saathi-history";
import {
  SAATHI_SYSTEM_PROMPT,
  SAATHI_SITE_KNOWLEDGE,
} from "@/data/saathi-knowledge";

// Streaming chat endpoint for SAATHI. Returns plain-text deltas over a
// ReadableStream so the client can render tokens as they arrive. The system
// prompt + site knowledge are sent as a cached prefix — every turn reuses the
// same prefix and only pays for the tail.

export const runtime = "nodejs";
// Allow long-running streams; default 60s would cut off mid-answer.
export const maxDuration = 60;

// Replies are capped at 4,000 characters by max_tokens; anything longer was
// not written by us, so it is cut rather than paid for as input.
const messageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(SAATHI_MAX_ASSISTANT_CHARS * 2),
});

const requestSchema = z
  .object({ messages: z.array(messageSchema).min(1).max(40) })
  .refine((d) => d.messages.at(-1)?.role === "user", "Last message must be from the user")
  .refine(
    (d) => d.messages.every((m) => m.role !== "user" || m.content.length <= SAATHI_MAX_USER_CHARS),
    "Message too long",
  );

export async function POST(request: Request) {
  // 20 messages per 5 minutes per IP — generous for a real conversation,
  // tight enough to deter abuse.
  const limit = rateLimit(`${getClientIp(request)}:saathi`, 20, 5 * 60 * 1000);
  if (!limit.allowed) {
    return new Response(
      JSON.stringify({
        error: "You're going a bit fast. Give it a minute and try again, or ask the team on WhatsApp.",
        handoff: true,
      }),
      {
        status: 429,
        headers: {
          "Content-Type": "application/json",
          "Retry-After": String(Math.ceil((limit.resetAt - Date.now()) / 1000)),
        },
      },
    );
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    console.error(
      JSON.stringify({
        event: "saathi_no_api_key",
        hint: "ANTHROPIC_API_KEY is not set in this environment. Add it in Vercel and redeploy.",
      }),
    );
    return new Response(
      JSON.stringify({
        error: "SAATHI can't answer right now. The ShaadiSetu team will be happy to help you directly on WhatsApp.",
        handoff: true,
      }),
      { status: 503, headers: { "Content-Type": "application/json" } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return new Response(
      JSON.stringify({ error: "Invalid message payload" }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }

  if (!takeAiBudget(request)) {
    console.warn(JSON.stringify({ event: "saathi_daily_cap", hint: "AI daily cap reached (src/lib/ai.ts)." }));
    return new Response(
      JSON.stringify({
        error: "SAATHI has reached its limit for today. The ShaadiSetu team can still help you on WhatsApp.",
        handoff: true,
      }),
      { status: 429, headers: { "Content-Type": "application/json" } },
    );
  }

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  // System prompt as one cacheable block. Thinking is left off: chat answers
  // do not need it, and it used up max_tokens before any text was written.
  const system: Anthropic.TextBlockParam[] = [
    {
      type: "text",
      text: `${SAATHI_SYSTEM_PROMPT}\n\n---\n\n${SAATHI_SITE_KNOWLEDGE}`,
      cache_control: { type: "ephemeral" },
    },
  ];

  return runSaathiChat({
    client,
    system,
    messages: trimSaathiHistory(parsed.data.messages),
    request,
  });
}
