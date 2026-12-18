"use client";

import { useRef } from "react";
import { useBackdropTone } from "@/hooks/useBackdropTone";
import { buildWhatsappUrl } from "@/lib/whatsapp";

// Floating "chat with us" button. Replaces the AI chat launcher while the AI
// assistant is switched off: every visitor question goes to the team on WhatsApp.
export default function WhatsAppButton() {
  const ref = useRef<HTMLAnchorElement>(null);
  const backdrop = useBackdropTone(ref, true);
  const href = buildWhatsappUrl({ context: "Sent from the ShaadiSetu website" });

  return (
    <a
      ref={ref}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with the ShaadiSetu team on WhatsApp"
      style={{ bottom: "max(1.25rem, env(safe-area-inset-bottom, 0px))" }}
      className={`fixed right-5 z-[55] flex items-center gap-2 px-4 py-3 transition-colors duration-300 ${
        backdrop === "dark"
          ? "bg-cream text-ink hover:bg-champagne shadow-[0_18px_40px_-12px_rgba(0,0,0,0.55)]"
          : "bg-ink text-cream hover:bg-bordeaux shadow-[0_18px_40px_-12px_rgba(0,0,0,0.35)]"
      }`}
    >
      <span
        className={`block w-2 h-2 rounded-full animate-pulse ${
          backdrop === "dark" ? "bg-bordeaux" : "bg-champagne"
        }`}
      />
      <span className="text-[0.7rem] uppercase tracking-[0.22em] font-medium">
        Chat on WhatsApp
      </span>
    </a>
  );
}
