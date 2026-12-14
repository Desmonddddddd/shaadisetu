import { notFound } from "next/navigation";
import { FEATURES } from "@/lib/features";

export default function Layout({ children }: { children: React.ReactNode }) {
  if (!FEATURES.stories) notFound();
  return children;
}
