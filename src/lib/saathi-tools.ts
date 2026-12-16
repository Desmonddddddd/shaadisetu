// Tools SAATHI may call. Each runs on the server and returns plain text/JSON
// for the model. Vendors come from the same search the /vendors page uses.
import { categories } from "@/data/categories";
import { db } from "@/lib/db";
import { searchVendors } from "@/lib/queries/search";

export const SAATHI_TOOLS = [
  {
    name: "search_vendors",
    description:
      "Look up SAMPLE vendor listings in the ShaadiSetu directory (not verified or reviewed). Returns up to 5 with name, category, city, price range and page link. Use when the visitor wants vendors; ask for city and category first if missing. Keep `query` to one or two plain words (for example 'candid' or 'mehendi') because every word must match.",
    input_schema: {
      type: "object" as const,
      properties: {
        category: {
          type: "string",
          description: `Category id or name. Ids: ${categories.map((c) => c.id).join(", ")}`,
        },
        city: { type: "string", description: "City name, for example Jaipur" },
        query: { type: "string", description: "Optional one or two keywords" },
      },
      additionalProperties: false,
    },
  },
];

export interface ToolResult {
  content: string;
  isError?: boolean;
}

function resolveCategory(input: string): string | null {
  const q = input.trim().toLowerCase();
  if (!q) return null;
  const exact = categories.find((c) => c.id === q || c.name.toLowerCase() === q);
  if (exact) return exact.id;
  const loose = categories.find(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.id.includes(q) ||
      c.subcategories.some((s) => s.name.toLowerCase().includes(q) || s.id.includes(q)),
  );
  return loose?.id ?? null;
}

async function searchVendorsTool(input: unknown): Promise<ToolResult> {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 80) : "");
  const category = str(raw.category);
  const city = str(raw.city);
  const query = str(raw.query);

  let categoryId: string | undefined;
  if (category) {
    const found = resolveCategory(category);
    if (!found) {
      return {
        content: `No category matches "${category}". Valid category ids: ${categories.map((c) => c.id).join(", ")}.`,
        isError: true,
      };
    }
    categoryId = found;
  }

  let cityRow: { id: string; name: string; slug: string } | null = null;
  if (city) {
    cityRow = await db.city.findFirst({
      where: { OR: [{ slug: city.toLowerCase().replace(/\s+/g, "-") }, { name: { equals: city, mode: "insensitive" } }] },
      select: { id: true, name: true, slug: true },
    });
    if (!cityRow) {
      return {
        content: `"${city}" is not a city in the directory. Suggest browsing /vendors, or hand over to the team on WhatsApp.`,
        isError: true,
      };
    }
  }

  const vendors = await searchVendors({
    q: query || undefined,
    cityId: cityRow?.id,
    categoryId,
    limit: 5,
  });

  const categoryName = (id: string) => categories.find((c) => c.id === id)?.name ?? id;
  const browse =
    cityRow && categoryId ? `/vendors/${cityRow.slug}/${categoryId}` : "/vendors";

  return {
    content: JSON.stringify({
      note: "SAMPLE listings. Not verified, no ratings or reviews to quote. Price range is the only price information. No availability or booking information.",
      count: vendors.length,
      vendors: vendors.map((v) => ({
        name: v.name,
        category: categoryName(v.categoryId),
        city: v.city.name,
        priceRange: v.priceRange,
        link: `/vendors/v/${v.id}`,
      })),
      browse_all: browse,
    }),
  };
}

/** Runs one tool call. Never throws: failures come back as an error result. */
export async function runSaathiTool(name: string, input: unknown): Promise<ToolResult> {
  try {
    if (name === "search_vendors") return await searchVendorsTool(input);
    return { content: `Unknown tool ${name}.`, isError: true };
  } catch (e) {
    console.error(`[saathi] tool ${name} failed`, e instanceof Error ? e.name : "error");
    return {
      content: "The vendor lookup is not available right now. Point to /vendors or hand over to the team on WhatsApp.",
      isError: true,
    };
  }
}
