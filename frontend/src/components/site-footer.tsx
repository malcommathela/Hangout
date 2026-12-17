import Image from "next/image";
import Link from "next/link";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-sage">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col items-start justify-between gap-3 px-5 py-8 sm:flex-row sm:items-center lg:px-16">
        <Link href="/" className="flex items-center gap-2">
          <Image src="/images/brand.svg" alt="" width={20} height={20} />
          <span className="font-display text-lg text-forest">Holiday Hangout</span>
        </Link>
        <p className="text-sm text-ink">Small gatherings. Real connection.</p>
        <Link href="/discover" className="flex items-center gap-1.5 text-sm font-semibold text-forest">
          Discover gatherings
          <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
        </Link>
      </div>
    </footer>
  );
}
