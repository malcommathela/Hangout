"use client";

import Image from "next/image";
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
  const activeSection = pathname.startsWith("/hosting") || pathname.startsWith("/create")
    ? "hosting"
    : pathname.startsWith("/my-gatherings")
      ? "my-gatherings"
      : pathname.startsWith("/discover") || pathname.startsWith("/gatherings")
        ? "discover"
        : "";

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper">
      <div className="mx-auto flex h-[76px] w-full max-w-[1440px] items-center justify-between gap-4 px-5 lg:px-16">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Holiday Hangout home">
          <Image src="/images/brand.svg" alt="" width={25} height={25} />
          <span className="font-display text-[22px] leading-[25px] text-forest">Holiday Hangout</span>
        </Link>

        {session ? (
          <>
            <nav aria-label="Primary" className="hidden items-center gap-2 md:flex">
              {links.map((link) => (
                <Link
                  key={link.section}
                  href={link.href}
                  aria-current={activeSection === link.section ? "page" : undefined}
                  className={cn(
                    "rounded-full px-4 py-2.5 text-sm font-semibold",
                    activeSection === link.section
                      ? "bg-sage text-forest"
                      : "text-muted-text hover:text-forest",
                  )}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
            <div className="flex items-center gap-3.5">
              <Button className="hidden rounded-full bg-forest text-paper hover:bg-forest-hover sm:inline-flex" render={<Link href="/create" />}>

                  <HugeiconsIcon icon={PlusSignIcon} size={16} />
                  Host a gathering
                
</Button>
              <Link href="/profile" aria-label="Your profile" className="shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-forest">
                <Image src="/images/alex.png" alt="" width={40} height={40} className="size-10 rounded-full object-cover" />
              </Link>
              <DropdownMenu>
                <DropdownMenuTrigger className="rounded-full p-2 text-forest md:hidden" aria-label="Open menu">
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
            <nav aria-label="Primary" className="hidden md:block">
              <Link
                href="/discover"
                className={cn(
                  "rounded-full px-4 py-2.5 text-sm font-semibold",
                  activeSection === "discover" ? "bg-sage text-forest" : "text-muted-text hover:text-forest",
                )}
              >
                Discover
              </Link>
            </nav>
            <div className="flex items-center gap-2">
              {ready && (
                <Link href="/sign-in" className="hidden px-3 py-2 text-sm font-semibold text-forest sm:block">
                  Sign in
                </Link>
              )}
              <Button className="rounded-full bg-forest text-paper hover:bg-forest-hover" render={<Link href="/sign-up" />}>
Sign up
</Button>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
