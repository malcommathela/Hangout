"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu01Icon, PlusSignIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const links = [
  { href: "/discover", label: "Discover", section: "discover" },
  { href: "/my-gatherings", label: "My gatherings", section: "my-gatherings" },
  { href: "/hosting", label: "Hosting", section: "hosting" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { session, ready, signOut } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const mounted = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  );

  const signedIn = mounted && ready && session;
  const activeSection = pathname.startsWith("/hosting") || pathname.startsWith("/create")
    ? "hosting"
    : pathname.startsWith("/my-gatherings")
      ? "my-gatherings"
      : pathname.startsWith("/discover") || pathname.startsWith("/gatherings")
        ? "discover"
        : "";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 transition-colors duration-200",
        scrolled ? "border-b border-line bg-white shadow-[0_2px_12px_rgba(28,21,16,0.08)]" : "bg-canvas",
      )}
    >
      <div className="mx-auto flex h-16 w-full max-w-[1280px] items-center justify-between gap-4 px-5 lg:px-10">
        <Link href="/" className="shrink-0 font-display text-[22px] font-black tracking-tight text-ink" aria-label="Holiday Hangout home">
          Holiday Hangout
        </Link>

        {signedIn ? (
          <>
            <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
              {links.map((link) => (
                <Link
                  key={link.section}
                  href={link.href}
                  aria-current={activeSection === link.section ? "page" : undefined}
                  className={cn(
                    "rounded-full px-3 py-2 text-[15px] font-medium whitespace-nowrap transition-colors lg:px-4",
                    activeSection === link.section
                      ? "bg-blush text-terracotta"
                      : "text-ink hover:text-terracotta",
                  )}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
            <div className="flex items-center gap-3">
              <Button render={<Link href="/create" />} className="hidden rounded-full bg-forest px-6 py-3 text-sm font-semibold whitespace-nowrap text-white transition hover:bg-forest-hover lg:inline-flex">
                <HugeiconsIcon icon={PlusSignIcon} size={16} />
                Host a gathering
              </Button>
              <Link href="/profile" aria-label="Your profile" className="shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-forest">
                <span
                  aria-hidden="true"
                  className="flex size-10 items-center justify-center rounded-full bg-forest text-sm font-bold text-white"
                >
                  {session.email.trim().charAt(0).toUpperCase() || "Y"}
                </span>
              </Link>
              <DropdownMenu>
                <DropdownMenuTrigger className="rounded-full p-2 text-ink md:hidden" aria-label="Open menu">
                  <HugeiconsIcon icon={Menu01Icon} size={22} />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {links.map((link) => (
                    <DropdownMenuItem key={link.section} render={<Link href={link.href} />}>
                      {link.label}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuItem render={<Link href="/create" />}>Host a gathering</DropdownMenuItem>
                  <DropdownMenuItem render={<Link href="/profile" />}>Profile</DropdownMenuItem>
                  <DropdownMenuItem onClick={signOut}>Sign out</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </>
        ) : (
          <>
            <nav aria-label="Primary" className="hidden items-center gap-7 text-[15px] font-medium text-ink md:flex">
              <Link href="/discover" aria-current={activeSection === "discover" ? "page" : undefined} className={activeSection === "discover" ? "text-terracotta" : "hover:text-terracotta"}>Discover</Link>
              <Link href="/#how-it-works" className="hover:text-terracotta">How it works</Link>
              <Link href="/hosting" className="hover:text-terracotta">Host</Link>
              <Link href="/sign-in" className="hover:text-terracotta">Sign in</Link>
            </nav>
            <div className="flex items-center gap-2">
              <Link href="/sign-in" className="px-3 py-2 text-[15px] font-medium text-ink sm:hidden">
                Sign in
              </Link>
              <Button render={<Link href="/sign-up" />} className="rounded-full bg-forest px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-hover">
                Join
              </Button>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
