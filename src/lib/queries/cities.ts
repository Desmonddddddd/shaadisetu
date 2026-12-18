import { db } from "@/lib/db";

/**
 * Cities that really have at least one live vendor listed. City pickers use
 * this so the site never implies supply in cities where nobody is listed.
 */
export async function getCitiesWithVendors() {
  return db.city.findMany({
    where: { vendors: { some: { moderationState: "live" } } },
    orderBy: { name: "asc" },
    select: { id: true, name: true, state: true },
  });
}
