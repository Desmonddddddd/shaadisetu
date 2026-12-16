// Approve, link, list and revoke vendor accounts.
//
//   npm run vendor:accounts -- list
//   npm run vendor:accounts -- approve <account-email> <vendor-id>
//   npm run vendor:accounts -- revoke <account-email>
//
// approve and revoke against a non-local database also need
// --confirm-host=<database host>, so production is never changed by accident.
import { config } from "dotenv";
import path from "path";
config({ path: path.resolve(process.cwd(), ".env.local"), quiet: true });
config({ path: path.resolve(process.cwd(), ".env"), quiet: true });

import { PrismaClient } from "../src/generated/prisma";
import { databaseHost, isLocalDatabaseUrl } from "../src/lib/dbGuard";
import {
  approveVendorAccount,
  listVendorAccounts,
  revokeVendorAccount,
} from "../src/lib/vendorApproval";

const USAGE = "Usage: vendor-accounts list | approve <email> <vendor-id> | revoke <email>";

async function main() {
  const args = process.argv.slice(2);
  const confirm = args.find((a) => a.startsWith("--confirm-host="))?.split("=")[1];
  const [command, email, vendorId] = args.filter((a) => !a.startsWith("--"));

  const valid =
    command === "list" ||
    (command === "approve" && email && vendorId) ||
    (command === "revoke" && email);
  if (!valid) throw new Error(USAGE);

  const url = process.env.DATABASE_URL;
  const host = databaseHost(url);
  if (!host) throw new Error("DATABASE_URL is unset or unreadable.");
  console.log(`Database host: ${host}`);
  if (command !== "list" && !isLocalDatabaseUrl(url) && confirm !== host) {
    throw new Error(`This is not a local database. Re-run with --confirm-host=${host}`);
  }

  const db = new PrismaClient();
  try {
    if (command === "list") {
      for (const a of await listVendorAccounts(db)) {
        console.log(
          [a.createdAt.toISOString().slice(0, 10), a.status, a.vendorId ?? "-", a.email].join("\t"),
        );
      }
    } else if (command === "approve") {
      const done = await approveVendorAccount(db, { email, vendorId });
      console.log(`Approved ${done.email} for "${done.vendorName}" (${vendorId}).`);
    } else {
      const done = await revokeVendorAccount(db, { email });
      console.log(`Revoked ${done.email}; it is pending and unlinked.`);
    }
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
