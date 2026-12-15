// Vendor photo uploads go straight from the browser to Vercel Blob, so they
// never pass through a server action or function body limit. This module holds
// the rules shared by the token route, the server action and the editor.

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const MAX_PORTFOLIO_IMAGES = 40;

// Read-write tokens look like vercel_blob_rw_<storeId>_<secret>.
function storeId(): string | null {
  const parts = (process.env.BLOB_READ_WRITE_TOKEN ?? "").split("_");
  return parts.length >= 5 && parts[3] ? parts[3].toLowerCase() : null;
}

/** Server only. */
export function isUploadConfigured(): boolean {
  return storeId() !== null;
}

export function portfolioPrefix(vendorId: string): string {
  return `portfolio/${vendorId}/`;
}

export function portfolioPathname(vendorId: string, filename: string): string {
  const safe = filename
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, "-")
    .replace(/^[.-]+|-+$/g, "")
    .slice(-60);
  return portfolioPrefix(vendorId) + (safe || "photo");
}

/** Server only: is this a file in our own store, in this vendor's folder? */
export function isOwnBlobUrl(url: string, vendorId: string): boolean {
  const id = storeId();
  if (!id) return false;
  try {
    const u = new URL(url);
    return (
      u.protocol === "https:" &&
      u.hostname === `${id}.public.blob.vercel-storage.com` &&
      u.pathname.startsWith(`/${portfolioPrefix(vendorId)}`)
    );
  } catch {
    return false;
  }
}
