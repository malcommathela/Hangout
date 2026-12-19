"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { signInUrlFor } from "@/lib/redirect";

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { session, ready } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (ready && !session) {
      const target = `${pathname ?? ""}${window.location.search}`;
      router.replace(signInUrlFor(target));
    }
  }, [ready, session, router, pathname]);

  if (!ready || !session) {
    return <p className="px-5 py-16 text-center text-muted-text lg:px-16">Loading…</p>;
  }
  return <>{children}</>;
}
