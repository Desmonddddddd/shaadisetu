/**
 * Returns `next` only if it is a path on this site, otherwise `fallback`.
 * Stops "?next=//evil.example" from turning a login into an open redirect.
 */
export function safeNextPath(next: string | null | undefined, fallback: string): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return fallback;
  // Backslashes and control characters are read as "/" or ignored by browsers.
  if (/[\\\u0000-\u001f\u007f]/.test(next)) return fallback;
  let url: URL;
  try {
    url = new URL(next, "https://site.invalid");
  } catch {
    return fallback;
  }
  if (url.origin !== "https://site.invalid" || url.pathname.startsWith("//")) return fallback;
  // A percent-encoded backslash can also be decoded into one later.
  if (/%5c/i.test(url.pathname)) return fallback;
  return url.pathname + url.search + url.hash;
}
