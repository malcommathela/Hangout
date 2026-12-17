"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { cognitoErrorMessage } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function SignInPage() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await signIn(email.trim(), password);
      router.push("/discover");
    } catch (err) {
      setError(cognitoErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bg-canvas px-5 py-16 lg:py-24">
      <section className="mx-auto w-full max-w-[560px] rounded-[24px] border border-line bg-paper p-8 sm:p-10">
        <p className="text-xs font-bold tracking-[0.96px] text-forest uppercase">Welcome back</p>
        <h1 className="mt-3 font-display text-4xl leading-[44px] text-ink sm:text-[40px]">Good to see you.</h1>
        <p className="mt-2 text-muted-text">Sign in to request a place, host a gathering, or pick up where you left off.</p>

        <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="alex.chen@example.com" autoComplete="email" />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          </div>
          {error && (
            <p role="alert" className="rounded-xl bg-blush px-4 py-3 text-sm font-medium text-terracotta">
              {error}
            </p>
          )}
          <Button type="submit" disabled={busy} className="h-11 self-start rounded-full bg-forest px-6 text-sm font-semibold text-paper hover:bg-forest-hover">
            {busy ? "Signing in…" : "Sign in"}
          </Button>
        </form>

        <p className="mt-6 text-sm text-muted-text">
          New to Holiday Hangout?{" "}
          <Link href="/sign-up" className="font-semibold text-forest underline-offset-4 hover:underline">
            Create a profile
          </Link>
        </p>
      </section>
    </div>
  );
}
