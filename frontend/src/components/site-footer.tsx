import Link from "next/link";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-white">
      <div className="mx-auto flex w-full max-w-[1280px] flex-col items-start justify-between gap-3 px-5 py-10 sm:flex-row sm:items-center lg:px-10">
        <Link href="/" className="font-display text-xl font-black tracking-tight text-ink">
          Holiday Hangout
        </Link>
        <p className="text-sm text-muted-text">Small gatherings. Real connection.</p>
        <Link href="/discover" className="flex items-center gap-1.5 text-sm font-semibold text-terracotta">
          Discover gatherings
          <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
        </Link>
      </div>
    </footer>
  );
}
