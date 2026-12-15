import { notFound } from "next/navigation";
import { FEATURES } from "@/lib/features";

// The blog posts are invented couple stories with no article behind them.
export default function Layout({ children }: { children: React.ReactNode }) {
  if (!FEATURES.stories) notFound();
  return children;
}
