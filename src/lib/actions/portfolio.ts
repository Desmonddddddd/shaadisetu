"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireVendorSession } from "@/lib/auth/session";
import { del, head } from "@vercel/blob";
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  MAX_PORTFOLIO_IMAGES,
  isOwnBlobUrl,
} from "@/lib/upload";

// The file is already in storage by the time this runs (see
// api/vendor/portfolio/upload); this records it against the vendor.
const addSchema = z.object({
  url: z.string().url().max(2048),
  caption: z.string().trim().max(120).optional(),
  eventType: z.string().trim().max(40).optional(),
});

export type AddPortfolioResult =
  | { ok: true; id: string; url: string }
  | { ok: false; error: string };

export async function addPortfolioImage(input: {
  url: string;
  caption?: string;
  eventType?: string;
}): Promise<AddPortfolioResult> {
  const { vendorId } = await requireVendorSession();
  const parsed = addSchema.safeParse(input);
  if (!parsed.success || !isOwnBlobUrl(parsed.data.url, vendorId)) {
    return { ok: false, error: "That upload is not valid" };
  }
  const { url, caption, eventType } = parsed.data;

  // Trust what storage says about the file, not what the browser says.
  try {
    const stored = await head(url);
    if (
      !ALLOWED_IMAGE_TYPES.includes(stored.contentType) ||
      stored.size > MAX_IMAGE_BYTES
    ) {
      return { ok: false, error: "Only JPG, PNG or WebP up to 8MB" };
    }
  } catch (e) {
    console.error("[portfolio] uploaded file not found", e);
    return { ok: false, error: "Upload did not complete. Please try again." };
  }

  const existing = await db.portfolioImage.findFirst({
    where: { vendorId, url },
    select: { id: true, url: true },
  });
  if (existing) return { ok: true, id: existing.id, url: existing.url };

  const count = await db.portfolioImage.count({ where: { vendorId } });
  if (count >= MAX_PORTFOLIO_IMAGES) return { ok: false, error: "Portfolio is full" };

  const row = await db.portfolioImage.create({
    data: {
      id: `blob_${randomUUID()}`,
      vendorId,
      url,
      caption: caption ?? "",
      eventType: eventType ?? "",
    },
    select: { id: true, url: true },
  });

  revalidatePath("/vendor/dashboard/portfolio");
  revalidatePath(`/vendors/v/${vendorId}`);
  return { ok: true, id: row.id, url: row.url };
}

export async function deletePortfolioImage(imageId: string): Promise<void> {
  const { vendorId } = await requireVendorSession();
  const image = await db.portfolioImage.findFirst({
    where: { id: imageId, vendorId },
    select: { url: true },
  });
  if (!image) return;
  await db.portfolioImage.deleteMany({ where: { id: imageId, vendorId } });
  await db.vendor.updateMany({
    where: { id: vendorId, coverImage: image.url },
    data: { coverImage: null },
  });
  if (isOwnBlobUrl(image.url, vendorId)) {
    // Best effort: an orphaned file is better than a failed delete.
    try {
      await del(image.url);
    } catch (e) {
      console.error("[portfolio] blob delete failed", e);
    }
  }
  revalidatePath("/vendor/dashboard/portfolio");
  revalidatePath(`/vendors/v/${vendorId}`);
  revalidatePath("/vendors");
}

export async function setCoverImage(url: string | null): Promise<void> {
  const { vendorId } = await requireVendorSession();

  // Only an image already in this vendor's portfolio can be the cover. Anything
  // else would end up in CSS url() and next/image on public pages.
  if (url) {
    const own = await db.portfolioImage.findFirst({
      where: { vendorId, url },
      select: { id: true },
    });
    if (!own) return;
  }

  await db.vendor.update({
    where: { id: vendorId },
    data: { coverImage: url },
  });
  revalidatePath("/vendor/dashboard/portfolio");
  revalidatePath(`/vendors/v/${vendorId}`);
  revalidatePath("/vendors");
}
