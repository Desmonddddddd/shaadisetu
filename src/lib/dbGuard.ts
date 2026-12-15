// Guards destructive tooling against pointing at a shared database. No imports:
// this runs from plain tsx scripts as well as from tests.

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

function effectiveHosts(url: string | undefined): string[] {
  if (!url) return [];
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return [];
  }
  if (parsed.protocol !== "postgres:" && parsed.protocol !== "postgresql:") return [];
  // Postgres lets ?host= override the host in the authority part.
  const override = parsed.searchParams.getAll("host");
  const hosts = override.length > 0 ? override : [parsed.hostname];
  return hosts.map((h) => (h.startsWith("/") ? h : h.toLowerCase())).filter(Boolean);
}

/** Host the client would connect to, or null if it cannot be determined. */
export function databaseHost(url: string | undefined): string | null {
  return effectiveHosts(url)[0] ?? null;
}

/** True only for a loopback host or a unix socket. Anything unclear is false. */
export function isLocalDatabaseUrl(url: string | undefined): boolean {
  const hosts = effectiveHosts(url);
  return hosts.length > 0 && hosts.every((h) => h.startsWith("/") || LOCAL_HOSTS.has(h));
}

export function assertLocalDatabase(url: string | undefined, action: string): void {
  if (isLocalDatabaseUrl(url)) return;
  // Only ever print the host: the URL carries credentials.
  const host = databaseHost(url) ?? "(unset or unreadable DATABASE_URL)";
  throw new Error(
    `Refusing to ${action}: it deletes data and ${host} is not a local database. ` +
      "Point DATABASE_URL at localhost.",
  );
}
