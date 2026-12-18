import Link from "next/link";

/**
 * "Show more" link for listings. It is a plain link to the next page of the
 * same filters, so it works without JavaScript and with the Back button.
 */
export function ShowMore({
  href,
  shown,
  total,
}: {
  href: string;
  shown: number;
  total: number;
}) {
  return (
    <div className="mt-10 text-center">
      <p className="text-[0.7rem] uppercase tracking-[0.22em] text-ink-soft mb-4">
        Showing {shown} of {total}
      </p>
      <Link
        href={href}
        scroll={false}
        className="inline-block border border-ink/30 px-8 py-3 text-[0.7rem] uppercase tracking-[0.22em] text-ink hover:bg-ink hover:text-cream transition-colors"
      >
        Show more vendors
      </Link>
    </div>
  );
}
