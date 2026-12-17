"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { createProfile } from "@/lib/api";
import { cognitoErrorMessage, confirmSignUp, signInWithPassword, signUpWithPassword } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function SignUpPage() {
  const router = useRouter();
  const { adoptSession } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [city, setCity] = useState("");
  const [code, setCode] = useState("");
  const [needsCode, setNeedsCode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function finishSignUp() {
    const session = await signInWithPassword(email.trim(), password);
    adoptSession(session);
    try {
      await createProfile(session.idToken || session.accessToken, {
        displayName: displayName.trim(),
        city: city.trim(),
      });
    } catch {
      // Profile may already exist or the API may be briefly unavailable; the profile page can create/update it.
    }
    router.push("/discover");
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (needsCode) {
        await confirmSignUp(email.trim(), code.trim());
        await finishSignUp();
        return;
      }
      await signUpWithPassword(email.trim(), password);
      try {
        await finishSignUp();
      } catch (err) {
        if ((err as { name?: string }).name === "UserNotConfirmedException") {
          setNeedsCode(true);
          setError("We sent a confirmation code to your email. Enter it below to finish signing up.");
          return;
        }
        throw err;
      }
    } catch (err) {
      setError(cognitoErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bg-canvas px-5 py-16 lg:py-24">
      <section className="mx-auto w-full max-w-[560px] rounded-[24px] border border-line bg-paper p-8 sm:p-10">
        <p className="text-xs font-bold tracking-[0.96px] text-forest uppercase">A seat for everyone</p>
        <h1 className="mt-3 font-display text-4xl leading-[44px] text-ink sm:text-[40px]">Find good company.</h1>
        <p className="mt-2 text-muted-text">Create a profile to request a place at a gathering near you.</p>

        <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-5" noValidate={false}>
          <div className="flex flex-col gap-2">
            <Label htmlFor="displayName">Display name</Label>
            <Input id="displayName" required value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Alex Chen" autoComplete="name" />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="alex.chen@example.com" autoComplete="email" />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
            <p className="text-xs text-muted-text">At least 8 characters with upper and lower case letters, a number, and a symbol.</p>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="city">City</Label>
            <Input id="city" required value={city} onChange={(e) => setCity(e.target.value)} placeholder="London, UK" autoComplete="address-level2" />
          </div>
          {needsCode && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="code">Confirmation code</Label>
              <Input id="code" required value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" />
            </div>
          )}
          {error && (
            <p role="alert" className="rounded-xl bg-blush px-4 py-3 text-sm font-medium text-terracotta">
              {error}
            </p>
          )}
          <Button type="submit" disabled={busy} className="h-11 self-start rounded-full bg-forest px-6 text-sm font-semibold text-paper hover:bg-forest-hover">
            {busy ? "Creating your profile…" : needsCode ? "Confirm and join" : "Create my profile"}
          </Button>
        </form>

        <p className="mt-6 text-sm text-muted-text">
          Already have an account?{" "}
          <Link href="/sign-in" className="font-semibold text-forest underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
      </section>
    </div>
  );
}
