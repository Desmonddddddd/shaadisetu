import { NextResponse } from "next/server";
import { curatedRequestSchema } from "@/lib/validators";
import { submitCuratedRequest } from "@/lib/leads";
import { rateLimit, getClientIp } from "@/lib/rateLimit";

export async function POST(request: Request) {
  const limit = rateLimit(`${getClientIp(request)}:curated`, 3, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many requests. Try again in a few minutes." },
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

  const parsed = curatedRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Validation failed", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const { saved, delivered } = await submitCuratedRequest({
    name: parsed.data.name,
    email: parsed.data.email,
    phone: parsed.data.phone || undefined,
    message: parsed.data.message,
  });
  if (!saved && !delivered) {
    return NextResponse.json(
      { ok: false, error: "Could not send request. Try again later." },
      { status: 502 },
    );
  }
  // 202: we hold the request, but nobody has been emailed yet.
  return NextResponse.json({ ok: true, delivered }, { status: delivered ? 201 : 202 });
}
