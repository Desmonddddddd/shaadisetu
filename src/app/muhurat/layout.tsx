import { notFound } from "next/navigation";
import { FEATURES } from "@/lib/features";

// The wedding date finder is hidden until a pandit or a current panchang has verified the dates.
export default function Layout({ children }: { children: React.ReactNode }) {
  if (!FEATURES.muhurat) notFound();
  return children;
}
