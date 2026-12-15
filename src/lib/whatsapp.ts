// One place for the owner's WhatsApp contact and the SAATHI handoff marker.
// Used by the chat bot (server and browser) and safe to import anywhere.

/** The owner's number: digits only, with country code. The owner should confirm it. */
export const DEFAULT_WHATSAPP_NUMBER = "917310815050";

/** The model ends a reply with this line when a person should take over. */
export const WHATSAPP_MARKER = "[[WHATSAPP]]";

const MAX_QUESTION_CHARS = 300;

/** Reads NEXT_PUBLIC_WHATSAPP_NUMBER, keeping digits only. Falls back to the default. */
export function getWhatsappNumber(raw: string | undefined = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER): string {
  const digits = (raw ?? "").replace(/\D/g, "").replace(/^00/, "");
  if (digits.length === 10) return `91${digits}`; // an Indian number without the country code
  if (digits.length >= 11 && digits.length <= 15) return digits;
  return DEFAULT_WHATSAPP_NUMBER;
}

/** https://wa.me link that opens a chat with the visitor's question already typed. */
export function buildWhatsappUrl(
  options: { question?: string; context?: string; number?: string } = {},
): string {
  const question = (options.question ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_QUESTION_CHARS);
  const context = options.context?.trim() || "Sent from the SAATHI chat on the ShaadiSetu website";
  const lines = ["Hello ShaadiSetu team,"];
  if (question) lines.push(`My question: ${question}`);
  lines.push(`(${context})`);
  return `https://wa.me/${options.number ?? getWhatsappNumber()}?text=${encodeURIComponent(lines.join("\n"))}`;
}

/** Removes the handoff marker from a reply and says whether it was there. */
export function stripHandoffMarker(text: string): { text: string; handoff: boolean } {
  if (!text.includes(WHATSAPP_MARKER)) return { text, handoff: false };
  return { text: text.split(WHATSAPP_MARKER).join("").replace(/\s+$/, ""), handoff: true };
}
