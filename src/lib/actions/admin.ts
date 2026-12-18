"use server";

// Admin vendor approval actions. Each one calls requireAdmin() itself: a
// server action is a public POST endpoint, so the page gate proves nothing.
// CSRF: Next only runs actions on same-origin POSTs (Origin vs Host check).
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import {
  approveAndCreate,
  approveAndLink,
  rejectAccount,
  revokeAccount,
  setListingVisibility,
} from "@/lib/adminVendors";
import { sendVendorApprovedEmail } from "@/lib/email";

const str = (f: FormData, k: string) => {
  const v = f.get(k);
  return typeof v === "string" ? v : "";
};

/** Best effort: never throws, never waits more than 3s. Skipped if Resend is unset. */
async function notifyApproved(email: string, businessName: string) {
  try {
    await Promise.race([
      sendVendorApprovedEmail(email, businessName),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ]);
  } catch {
    // Not configured or Resend failed: the approval itself already succeeded.
  }
}

function finish(result: { ok: boolean; code?: string }, done: string): never {
  revalidatePath("/admin/vendors");
  redirect(
    result.ok ? `/admin/vendors?done=${done}` : `/admin/vendors?err=${result.code ?? "invalid"}`,
  );
}

export async function approveLinkAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const r = await approveAndLink(db, admin.email, {
    accountId: str(formData, "accountId"),
    vendor: str(formData, "vendor"),
    acknowledgeSample: formData.get("ackSample") === "on",
  });
  if (r.ok) await notifyApproved(r.email, r.vendorName);
  finish(r, "approved");
}

export async function approveCreateAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const r = await approveAndCreate(db, admin.email, {
    accountId: str(formData, "accountId"),
    name: str(formData, "name"),
    cityId: str(formData, "cityId"),
    categoryId: str(formData, "categoryId"),
  });
  if (r.ok) await notifyApproved(r.email, r.vendorName);
  finish(r, "created");
}

export async function rejectAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const reason = str(formData, "reason");
  const r = await rejectAccount(db, admin.email, {
    accountId: str(formData, "accountId"),
    ...(reason ? { reason } : {}),
  });
  finish(r, "rejected");
}

export async function revokeAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const r = await revokeAccount(db, admin.email, { accountId: str(formData, "accountId") });
  finish(r, "revoked");
}

export async function setVisibilityAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const live = str(formData, "live") === "true";
  const r = await setListingVisibility(db, admin.email, {
    vendorId: str(formData, "vendorId"),
    live,
    acknowledgeSample: formData.get("ackSample") === "on",
  });
  revalidatePath("/", "layout");
  finish(r, live ? "published" : "unpublished");
}
