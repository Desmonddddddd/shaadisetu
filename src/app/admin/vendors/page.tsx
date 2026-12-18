import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { isSampleListing } from "@/lib/sample-listing";
import {
  approveCreateAction,
  approveLinkAction,
  rejectAction,
  revokeAction,
  setVisibilityAction,
} from "@/lib/actions/admin";

// Everything rendered below goes through React's escaping; there is no
// dangerouslySetInnerHTML and no URL-supplied text (only fixed codes).
const DONE: Record<string, string> = {
  approved: "Account approved and linked.",
  created: "Listing created and account approved. Use Publish under Active accounts when it should go live.",
  rejected: "Application rejected.",
  revoked: "Account revoked. It is pending and unlinked.",
  published: "Listing is now live and visible to the public.",
  unpublished: "Listing hidden from the public (pending).",
};
const ERR: Record<string, string> = {
  invalid: "That input was not valid.",
  account_missing: "That account no longer exists.",
  not_pending: "That account is no longer pending. Reload and check.",
  not_active: "That account is not active.",
  vendor_missing: "No listing matches that id or name.",
  vendor_ambiguous: "More than one listing has that name. Use the listing id.",
  vendor_taken: "That listing is already linked to another account.",
  sample_needs_ack: "That is a sample listing. Tick the box to confirm if you really mean it.",
  bad_city: "Pick a valid city.",
  bad_category: "Pick a valid category.",
  email_in_use: "A listing already uses this applicant's email. Link to it instead.",
};

const input = "w-full px-3 py-2 border border-gray-200 rounded-lg bg-white text-sm";
const btn = "px-3 py-2 rounded-lg text-sm font-medium";
const fmt = (d: Date) => d.toISOString().slice(0, 16).replace("T", " ") + " UTC";

export default async function AdminVendorsPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string; err?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const done = sp.done ? DONE[sp.done] : undefined;
  const err = sp.err ? (ERR[sp.err] ?? ERR.invalid) : undefined;

  const [pending, active, cities, categories, unlinked, audit] = await Promise.all([
    db.vendorAccount.findMany({
      where: { status: "pending" },
      select: { id: true, email: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    }),
    db.vendorAccount.findMany({
      where: { status: "active" },
      select: { id: true, email: true, vendor: { select: { id: true, name: true, moderationState: true } } },
      orderBy: { createdAt: "asc" },
    }),
    db.city.findMany({ select: { id: true, name: true, state: true }, orderBy: { name: "asc" } }),
    db.category.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    db.vendor.findMany({
      where: { account: null },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    db.adminAuditLog.findMany({ orderBy: { createdAt: "desc" }, take: 10 }),
  ]);
  const linkable = unlinked.filter((v) => !isSampleListing(v)).slice(0, 500);

  return (
    <main>
      <h1 className="text-2xl font-semibold text-slate-900 mb-1">Vendor applications</h1>
      <p className="text-sm text-slate-600 mb-4">
        Signup stores only the applicant&apos;s email, so the business name, city and category
        are entered here when you create a new listing. Check the business is theirs before
        approving.
      </p>

      {done && (
        <p role="status" className="mb-4 rounded-lg bg-green-50 border border-green-200 px-3 py-2 text-sm text-green-800">
          {done}
        </p>
      )}
      {err && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-800">
          {err}
        </p>
      )}

      <h2 className="text-lg font-semibold text-slate-900 mb-2">Pending ({pending.length})</h2>
      {pending.length === 0 && <p className="text-sm text-slate-500 mb-6">No pending applications.</p>}
      <ul className="space-y-4 mb-8">
        {pending.map((a) => (
          <li key={a.id} className="border border-gray-200 rounded-lg p-4 bg-white">
            <p className="font-medium text-slate-900 break-all">{a.email}</p>
            <p className="text-xs text-slate-500 mb-3">Applied {fmt(a.createdAt)}</p>

            <div className="grid gap-4 md:grid-cols-2">
              <form action={approveLinkAction} className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-800">Approve and link to an existing listing</h3>
                <input type="hidden" name="accountId" value={a.id} />
                <input
                  name="vendor"
                  required
                  maxLength={120}
                  list={`vendors-${a.id}`}
                  placeholder="Listing name or id"
                  aria-label="Listing name or id"
                  className={input}
                  autoComplete="off"
                />
                <datalist id={`vendors-${a.id}`}>
                  {linkable.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </datalist>
                <label className="flex items-start gap-2 text-xs text-slate-600">
                  <input type="checkbox" name="ackSample" className="mt-0.5" />
                  <span>I understand this is a sample listing</span>
                </label>
                <button type="submit" className={`${btn} bg-shaadi-deep text-white`}>
                  Approve and link
                </button>
              </form>

              <form action={approveCreateAction} className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-800">Approve and create a new listing</h3>
                <input type="hidden" name="accountId" value={a.id} />
                <input name="name" required minLength={2} maxLength={120} placeholder="Business name" aria-label="Business name" className={input} />
                <select name="cityId" required defaultValue="" aria-label="City" className={input}>
                  <option value="" disabled>City</option>
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}, {c.state}</option>
                  ))}
                </select>
                <select name="categoryId" required defaultValue="" aria-label="Category" className={input}>
                  <option value="" disabled>Category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <p className="text-xs text-slate-500">
                  Created not verified and awaiting moderation, so it is not public yet.
                </p>
                <button type="submit" className={`${btn} bg-shaadi-deep text-white`}>
                  Approve and create listing
                </button>
              </form>
            </div>

            <form action={rejectAction} className="mt-4 flex flex-col sm:flex-row gap-2 border-t border-gray-100 pt-3">
              <input type="hidden" name="accountId" value={a.id} />
              <input name="reason" maxLength={500} placeholder="Reason (optional, kept in the audit log)" aria-label="Rejection reason" className={input} />
              <button type="submit" className={`${btn} border border-red-300 text-red-700 bg-white`}>
                Reject
              </button>
            </form>
          </li>
        ))}
      </ul>

      <h2 className="text-lg font-semibold text-slate-900 mb-2">Active accounts ({active.length})</h2>
      {active.length === 0 && <p className="text-sm text-slate-500 mb-6">None yet.</p>}
      <ul className="space-y-2 mb-8">
        {active.map((a) => (
          <li key={a.id} className="border border-gray-200 rounded-lg p-3 bg-white flex flex-col sm:flex-row sm:items-center gap-2 justify-between">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 break-all">{a.email}</p>
              <p className="text-xs text-slate-500 break-all">
                {a.vendor ? `${a.vendor.name} (${a.vendor.id})` : "No listing"}
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:items-end">
              {a.vendor && (
                <form action={setVisibilityAction} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="vendorId" value={a.vendor.id} />
                  <input type="hidden" name="live" value={a.vendor.moderationState === "live" ? "false" : "true"} />
                  {isSampleListing(a.vendor) && (
                    <label className="flex items-center gap-1 text-xs text-slate-600">
                      <input type="checkbox" name="ackSample" />
                      <span>I understand this is a sample listing</span>
                    </label>
                  )}
                  <span className="text-xs text-slate-500">
                    {a.vendor.moderationState === "live" ? "Live" : "Not public"}
                  </span>
                  <button type="submit" className={`${btn} border border-gray-300 text-slate-800 bg-white`}>
                    {a.vendor.moderationState === "live" ? "Unpublish" : "Publish"}
                  </button>
                </form>
              )}
              <form action={revokeAction}>
                <input type="hidden" name="accountId" value={a.id} />
                <button type="submit" className={`${btn} border border-red-300 text-red-700 bg-white`}>
                  Revoke
                </button>
              </form>
            </div>
          </li>
        ))}
      </ul>

      <h2 className="text-lg font-semibold text-slate-900 mb-2">Recent activity</h2>
      <ul className="text-xs text-slate-600 space-y-1">
        {audit.length === 0 && <li>Nothing yet.</li>}
        {audit.map((e) => (
          <li key={e.id} className="break-words">
            {fmt(e.createdAt)} · {e.actorEmail} · {e.action} · {e.detail}
          </li>
        ))}
      </ul>
    </main>
  );
}
