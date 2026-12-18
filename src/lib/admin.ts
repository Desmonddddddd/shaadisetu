// Owner-only admin gate.
//
// Which account signs in: a normal UserAccount, through /account/login. The
// owner needs no separate admin credential; being admin is just "my
// UserAccount email is listed in ADMIN_EMAILS". Vendor sessions are never
// admins, even if a vendor shares the owner's email, because applicants choose
// their own vendor email and an applicant must not be able to claim it.
//
// The email is read from the database row, not from the session token, and
// compared case-insensitively against the comma-separated ADMIN_EMAILS.
// Unset or empty ADMIN_EMAILS means nobody is admin. Anyone who is not admin
// gets notFound(), so the page does not reveal that it exists.
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth/auth";
import { db } from "@/lib/db";

export function adminEmails(raw: string | undefined = process.env.ADMIN_EMAILS): string[] {
  return (raw ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export async function getAdmin(): Promise<{ email: string } | null> {
  const allowed = adminEmails();
  if (allowed.length === 0) return null;
  const session = await auth();
  const u = session?.user as { id?: string; kind?: string } | undefined;
  if (!u?.id || u.kind !== "user") return null;
  const account = await db.userAccount.findUnique({ where: { id: u.id } });
  if (!account) return null;
  const email = account.email.trim().toLowerCase();
  return allowed.includes(email) ? { email } : null;
}

/** Call at the top of every admin page AND every admin server action. */
export async function requireAdmin(): Promise<{ email: string }> {
  const admin = await getAdmin();
  if (!admin) notFound();
  return admin;
}
