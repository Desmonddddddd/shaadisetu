import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin";

// Never indexed, never linked from public navigation. Non-admins get a 404.
export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <div className="max-w-5xl mx-auto px-4 py-6">{children}</div>;
}
