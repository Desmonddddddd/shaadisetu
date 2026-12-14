import { notFound } from "next/navigation";
import { FEATURES } from "@/lib/features";

export default function Layout({ children }: { children: React.ReactNode }) {
  if (!FEATURES.discover) notFound();
  return children;
}
