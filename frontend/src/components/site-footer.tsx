import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="bg-stone-surface">
      <div className="mx-auto grid w-full max-w-[1280px] gap-10 px-5 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr] lg:px-10">
        <div>
          <Link href="/" className="font-display text-xl font-black tracking-tight text-ink">
            Holiday Hangout
          </Link>
          <p className="mt-3 max-w-[320px] text-sm leading-[1.6] text-muted-text">
            The antidote to loneliness. Find welcoming, small in-person gatherings, make friends, and feel less lonely.
          </p>
        </div>
        <nav aria-label="Platform">
          <h2 className="text-sm font-semibold text-ink">Platform</h2>
          <ul className="mt-4 flex flex-col gap-2.5 text-sm text-muted-text">
            <li><Link href="/discover" className="hover:text-terracotta">Discover Gatherings</Link></li>
            <li><Link href="/#how-it-works" className="hover:text-terracotta">How it works</Link></li>
            <li><Link href="/create" className="hover:text-terracotta">Host a Gathering</Link></li>
          </ul>
        </nav>
        <nav aria-label="Legal">
          <h2 className="text-sm font-semibold text-ink">Legal</h2>
          <ul className="mt-4 flex flex-col gap-2.5 text-sm text-muted-text">
            <li><Link href="/terms" className="hover:text-terracotta">Terms of Service</Link></li>
            <li><Link href="/privacy" className="hover:text-terracotta">Privacy Policy</Link></li>
            <li><Link href="/guidelines" className="hover:text-terracotta">Community Guidelines</Link></li>
          </ul>
        </nav>
      </div>
      <div className="mx-auto w-full max-w-[1280px] px-5 pb-10 lg:px-10">
        <p className="text-xs text-muted-text">© 2026 Holiday Hangout. All rights reserved.</p>
      </div>
    </footer>
  );
}
