// Issues short-lived, narrowly scoped tokens so a signed-in vendor can upload
// one photo directly to Vercel Blob. The portfolio row is written afterwards by
// addPortfolioImage, which re-checks the stored file.
import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import {
  requireVendorSession,
  ForbiddenError,
  UnauthorizedError,
} from "@/lib/auth/session";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rateLimit";
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  MAX_PORTFOLIO_IMAGES,
  isUploadConfigured,
  portfolioPrefix,
} from "@/lib/upload";

const fail = (error: string, status: number) =>
  NextResponse.json({ ok: false, error }, { status });

export async function POST(request: Request) {
  if (!isUploadConfigured()) return fail("Photo uploads are not set up yet", 503);

  let vendorId: string;
  try {
    ({ vendorId } = await requireVendorSession());
  } catch (e) {
    if (e instanceof UnauthorizedError) return fail("Please sign in again", 401);
    if (e instanceof ForbiddenError) return fail("Account is not active", 403);
    throw e;
  }

  const body = (await request.json().catch(() => null)) as HandleUploadBody | null;
  if (body?.type !== "blob.generate-client-token") return fail("Invalid request", 400);
  if (!body.payload?.pathname?.startsWith(portfolioPrefix(vendorId))) {
    return fail("Invalid file path", 400);
  }

  if (!rateLimit(`${vendorId}:upload`, 30, 10 * 60 * 1000).allowed) {
    return fail("Too many uploads. Try again in a few minutes.", 429);
  }
  const count = await db.portfolioImage.count({ where: { vendorId } });
  if (count >= MAX_PORTFOLIO_IMAGES) return fail("Portfolio is full", 400);

  try {
    const result = await handleUpload({
      request,
      body,
      onBeforeGenerateToken: async () => ({
        allowedContentTypes: ALLOWED_IMAGE_TYPES,
        maximumSizeInBytes: MAX_IMAGE_BYTES,
        addRandomSuffix: true,
        validUntil: Date.now() + 10 * 60 * 1000,
      }),
    });
    return NextResponse.json(result);
  } catch (e) {
    console.error("[upload] token generation failed", e);
    return fail("Could not start the upload", 500);
  }
}
