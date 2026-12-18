import { getOptionalVendorSession } from "@/lib/auth/session";
import { buildWhatsappUrl } from "@/lib/whatsapp";

export default async function VendorPendingPage() {
  const sess = await getOptionalVendorSession();
  if (sess?.status === "rejected") {
    const href = buildWhatsappUrl({
      question: "My vendor application was not approved. Can you tell me more?",
      context: "Sent from the ShaadiSetu vendor pending page",
    });
    return (
      <main className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold text-slate-900 mb-2">Application not approved</h1>
        <p className="text-slate-600 mb-4">
          We could not approve your vendor application. If you think this is a mistake, you can
          message our team on WhatsApp.
        </p>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block bg-shaadi-deep text-white px-4 py-2 rounded-lg font-medium"
        >
          Message the team on WhatsApp
        </a>
      </main>
    );
  }
  return (
    <main className="max-w-xl mx-auto px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold text-slate-900 mb-2">Account pending review</h1>
      <p className="text-slate-600">
        Thanks for signing up! Your account isn&apos;t linked to a vendor profile yet. Our
        team will review your application and email you when it&apos;s active.
      </p>
    </main>
  );
}
