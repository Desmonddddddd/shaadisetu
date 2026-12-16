// Limits on what one SAATHI request may carry. Shared by the chat box and the
// route, so the box never sends something the route would refuse.
export const SAATHI_MAX_USER_CHARS = 1000;
export const SAATHI_MAX_ASSISTANT_CHARS = 4000;
export const SAATHI_MAX_TURNS = 10;

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

/** Last turns only, beginning with a user turn, with assistant turns cut to size. */
export function trimSaathiHistory<T extends ChatTurn>(messages: T[]): ChatTurn[] {
  const recent = messages.slice(-SAATHI_MAX_TURNS);
  const firstUser = recent.findIndex((m) => m.role === "user");
  return recent.slice(Math.max(firstUser, 0)).map((m) =>
    m.role === "assistant"
      ? { role: m.role, content: m.content.slice(0, SAATHI_MAX_ASSISTANT_CHARS) }
      : { role: m.role, content: m.content },
  );
}
