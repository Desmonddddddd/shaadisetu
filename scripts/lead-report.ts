// Prints leads that reached nobody. Read-only.
//   DATABASE_URL=... npm run leads:report
// Falls back to .env.local / .env, like the seed script.
import { config } from "dotenv";
import path from "path";
config({ path: path.resolve(process.cwd(), ".env.local") });
config({ path: path.resolve(process.cwd(), ".env") });

async function main() {
  const { db } = await import("../src/lib/db");
  const { buildLeadReport, formatLeadReport } = await import("../src/lib/lead-report");
  try {
    console.log(formatLeadReport(await buildLeadReport(db)));
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
