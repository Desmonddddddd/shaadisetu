import { db } from "@/lib/db";
import { toPublicVendor } from "@/lib/queries/publicVendor";
import { TopVendorsClient } from "./TopVendorsClient";

export default async function TopVendors() {
  const rows = await db.vendor.findMany({
    where: { moderationState: "live" },
    orderBy: [{ name: "asc" }],
    take: 6,
    include: {
      city: { select: { name: true } },
      category: { select: { name: true } },
    },
  });
  const vendors = rows.map((r) => ({
    vendor: toPublicVendor(r),
    categoryName: r.category.name,
  }));
  if (vendors.length === 0) return null;
  return <TopVendorsClient vendors={vendors} />;
}
