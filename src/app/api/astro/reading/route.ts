import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { FEATURES } from "@/lib/features";
import { astroReadingInputSchema } from "@/lib/validators";
import { getKundli } from "@/lib/prokerala";
import {
  ASTRO_READING_SYSTEM,
  buildReadingPrompt,
} from "@/lib/astro-narrative";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import {
  AI_MAX_TOKENS,
  AI_MODEL,
  AI_TIMEOUT_MS,
  streamToSse,
  takeAiBudget,
} from "@/lib/ai";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  if (!FEATURES.kundli) return new NextResponse(null, { status: 404 });

  const limit = rateLimit(`${getClientIp(request)}:astro-reading`, 10, 5 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Slow down — try again in a few minutes." },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.ceil((limit.resetAt - Date.now()) / 1000)),
        },
      },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = astroReadingInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Validation failed", issues: parsed.error.issues },
      { status: 400 },
    );
  }
  const { person, focus, narrative } = parsed.data;
  const result = await getKundli(person);

  if (!narrative) {
    return NextResponse.json({ ok: true, result }, { status: 200 });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { ok: true, result, narrativeUnavailable: true },
      { status: 200 },
    );
  }

  // Over the daily budget: the chart is still returned, only the story is not.
  if (!takeAiBudget(request)) {
    return NextResponse.json(
      { ok: true, result, narrativeUnavailable: true },
      { status: 200 },
    );
  }

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const system: Anthropic.TextBlockParam[] = [
    {
      type: "text",
      text: ASTRO_READING_SYSTEM,
      cache_control: { type: "ephemeral" },
    },
  ];
  const userMessage = buildReadingPrompt(result, person, focus);

  const stream = client.messages.stream(
    {
      model: AI_MODEL,
      max_tokens: AI_MAX_TOKENS,
      system,
      messages: [{ role: "user", content: userMessage }],
    },
    { signal: request.signal, timeout: AI_TIMEOUT_MS },
  );

  return streamToSse({
    stream,
    endpoint: "astro.reading",
    request,
    errorMessage: "Could not generate the reading. Try again in a moment.",
    first: { type: "result", result },
  });
}
