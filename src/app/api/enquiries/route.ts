import { NextResponse } from "next/server";
import { enquirySchema } from "@/lib/validators";
import { createEnquiry, VendorUnavailableError } from "@/lib/queries/enquiries";
import { Prisma } from "@/generated/prisma";
import { notifyVendorOfEnquiry } from "@/lib/leads";
import { getOptionalUserSession } from "@/lib/auth/session";
import { rateLimit, getClientIp } from "@/lib/rateLimit";

export async function POST(request: Request) {
  // 5 enquiries per IP per 5 minutes — generous for legitimate users,
  // tight enough to make spam unattractive.
  const limit = rateLimit(`${getClientIp(request)}:enquiry`, 5, 5 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many enquiries. Try again in a few minutes." },
      { status: 429, headers: { "Retry-After": String(Math.ceil((limit.resetAt - Date.now()) / 1000)) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = enquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Validation failed", issues: parsed.error.issues },
      { status: 400 },
    );
  }
  try {
    const userSess = await getOptionalUserSession();
    const { id } = await createEnquiry({
      ...parsed.data,
      userId: userSess?.userId ?? null,
    });
    // Awaited, not fire-and-forget: a serverless instance can freeze after the
    // response, and the caller needs to know whether the vendor was told.
    const vendorNotified = await notifyVendorOfEnquiry(id, parsed.data.vendorId, parsed.data);
    return NextResponse.json({ ok: true, id, vendorNotified }, { status: 201 });
  } catch (e) {
    if (e instanceof VendorUnavailableError) {
      return NextResponse.json({ ok: false, error: "Vendor not found" }, { status: 400 });
    }
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2003") {
      return NextResponse.json(
        { ok: false, error: "Vendor not found" },
        { status: 400 },
      );
    }
    console.error("[enquiries] persist failed", e);
    return NextResponse.json(
      { ok: false, error: "Could not save enquiry" },
      { status: 500 },
    );
  }
}
