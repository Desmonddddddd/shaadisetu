/** "Show more" paging for vendor listings. The page number lives in the URL. */
export const PAGE_SIZE = 24;
const MAX_PAGE = 50;

export function parsePage(raw: string | undefined | null): number {
  const n = Math.floor(Number(raw));
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(n, MAX_PAGE);
}

/** Pages are cumulative: page 3 shows the first 3 * PAGE_SIZE results. */
export function limitForPage(page: number): number {
  return page * PAGE_SIZE;
}

export function hasMore(total: number, shown: number): boolean {
  return total > shown;
}

export function pageHref(
  base: string,
  params: Record<string, string | undefined>,
  page: number,
): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v && v.trim()) sp.set(k, v);
  }
  sp.set("page", String(page));
  return `${base}?${sp.toString()}`;
}
