// Demo vendors created by prisma/seed.ts have ids "v1", "v2", ... . Nothing in
// the app creates vendors with ids of that shape, so the id is enough to tell a
// demo listing apart, without needing the vendor's email on the client.
export function isSampleListing(vendor: { id: string }): boolean {
  return /^v\d+$/.test(vendor.id);
}
