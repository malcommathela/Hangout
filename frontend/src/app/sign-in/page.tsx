"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { safeReturnUrl } from "@/lib/redirect";
import { cognitoErrorMessage, confirmForgotPassword, forgotPassword } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function SignInContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signIn, session, ready } = useAuth();
  const returnUrl = safeReturnUrl(searchParams.get("returnUrl"));

  useEffect(() => {
    if (ready && session) router.replace(returnUrl);
  }, [ready, session, router, returnUrl]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [resetStep, setResetStep] = useState<"email" | "code">("email");
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await signIn(email.trim(), password);
      router.replace(safeReturnUrl(returnUrl));
    } catch (err) {
      setError(cognitoErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function onSendResetCode(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await forgotPassword(email.trim());
      setResetStep("code");
      setResetMessage("We sent a reset code to your email.");
    } catch (err) {
      setError(cognitoErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function onConfirmReset(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await confirmForgotPassword(email.trim(), resetCode.trim(), newPassword);
      setResetMode(false);
      setResetStep("email");
      setResetCode("");
      setNewPassword("");
      setPassword("");
      setResetMessage("Password updated — sign in with your new password.");
    } catch (err) {
      setError(cognitoErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (!ready || session) {
    return <p className="px-5 py-16 text-center text-muted-text lg:px-16">Loading…</p>;
  }

  return (
    <div className="bg-canvas px-5 py-16 lg:py-24">
      <section className="mx-auto w-full max-w-[440px] rounded-2xl border border-line bg-white p-8 shadow-[0_2px_12px_rgba(28,21,16,0.08)] sm:p-10">
        <p className="text-xs font-bold tracking-[0.96px] text-forest uppercase">Welcome back</p>
        <h1 className="mt-3 font-display text-4xl leading-[44px] text-ink sm:text-[40px]">Good to see you.</h1>
        <p className="mt-2 text-muted-text">Sign in to request a place, host a gathering, or pick up where you left off.</p>

        {resetMessage && (
          <p role="status" className="mt-6 rounded-xl bg-sage px-4 py-3 text-sm font-medium text-ink">
            {resetMessage}
          </p>
        )}

        {resetMode ? (
          resetStep === "email" ? (
            <form onSubmit={onSendResetCode} className="mt-8 flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <Label htmlFor="resetEmail">Email</Label>
                <Input id="resetEmail" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="alex.chen@example.com" autoComplete="email" />
              </div>
              {error && (
                <p role="alert" className="rounded-xl bg-blush px-4 py-3 text-sm font-medium text-terracotta">
                  {error}
                </p>
              )}
              <div className="flex items-center gap-3">
                <Button type="submit" disabled={busy} className="h-11 rounded-full bg-forest px-6 text-sm font-semibold text-white hover:bg-forest-hover">
                  {busy ? "Sending…" : "Send reset code"}
                </Button>
                <button type="button" onClick={() => setResetMode(false)} className="text-sm font-semibold text-terracotta">
                  Back to sign in
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={onConfirmReset} className="mt-8 flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <Label htmlFor="resetCode">Reset code</Label>
                <Input id="resetCode" required value={resetCode} onChange={(e) => setResetCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="newPassword">New password</Label>
                <Input id="newPassword" type="password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" />
              </div>
              {error && (
                <p role="alert" className="rounded-xl bg-blush px-4 py-3 text-sm font-medium text-terracotta">
                  {error}
                </p>
              )}
              <div className="flex items-center gap-3">
                <Button type="submit" disabled={busy} className="h-11 rounded-full bg-forest px-6 text-sm font-semibold text-white hover:bg-forest-hover">
                  {busy ? "Updating…" : "Reset password"}
                </Button>
                <button type="button" onClick={() => { setResetMode(false); setResetStep("email"); }} className="text-sm font-semibold text-terracotta">
                  Back to sign in
                </button>
              </div>
            </form>
          )
        ) : (
        <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="alex.chen@example.com" autoComplete="email" />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
            <button
              type="button"
              onClick={() => { setResetMode(true); setError(null); }}
              className="self-start text-sm font-semibold text-terracotta underline-offset-4 hover:underline"
            >
              Forgot password?
            </button>
          </div>
          {error && (
            <p role="alert" className="rounded-xl bg-blush px-4 py-3 text-sm font-medium text-terracotta">
              {error}
            </p>
          )}
          <Button type="submit" disabled={busy} className="h-12 w-full rounded-full bg-forest px-6 text-base font-semibold text-white hover:bg-forest-hover">
            {busy ? "Signing in…" : "Sign in"}
          </Button>
        </form>
        )}

        <p className="mt-6 text-sm text-muted-text">
          New to Holiday Hangout?{" "}
          <Link href={`/sign-up?returnUrl=${encodeURIComponent(returnUrl)}`} className="font-semibold text-forest underline-offset-4 hover:underline">
            Create a profile
          </Link>
        </p>
      </section>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<p className="px-5 py-16 text-center text-muted-text lg:px-16">Loading…</p>}>
      <SignInContent />
    </Suspense>
  );
}
