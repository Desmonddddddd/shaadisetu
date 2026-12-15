// Run before `prisma migrate reset`, which drops every table. Loads the same
// env files the Prisma CLI does (not .env.local), so it checks the same URL.
import { config } from "dotenv";
import path from "path";
import { assertLocalDatabase } from "../src/lib/dbGuard";

config({ path: path.resolve(process.cwd(), ".env"), quiet: true });
config({ path: path.resolve(process.cwd(), "prisma/.env"), quiet: true });

try {
  assertLocalDatabase(process.env.DATABASE_URL, "reset the database");
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}
