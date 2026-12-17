"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { session, ready } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (ready && !session) router.replace("/sign-in");
  }, [ready, session, router]);

  if (!ready) {
    return <p className="px-5 py-16 text-center text-muted-text lg:px-16">Loading…</p>;
  }
  if (!session) return null;
  return <>{children}</>;
}
