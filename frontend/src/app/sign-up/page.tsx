"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useAuth } from "@/lib/auth";
import { safeReturnUrl } from "@/lib/redirect";
import { createProfile } from "@/lib/api";
import { cognitoErrorMessage, confirmSignUp, signInWithPassword, signUpWithPassword } from "@/lib/session";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const interestOptions = [
  "Coffee",
  "Food & drink",
  "Walks",
  "Books",
  "Board games",
  "Art",
  "Photography",
  "Live music",
  "Cooking",
  "Running",
  "Theatre",
  "New to London",
];

const stepLabels = ["Account", "Interests", "Location"];

function SignUpContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { adoptSession, session, ready } = useAuth();
  const returnUrl = safeReturnUrl(searchParams.get("returnUrl"));

  useEffect(() => {
    if (ready && session) router.replace(returnUrl);
  }, [ready, session, router, returnUrl]);
  const [step, setStep] = useState(1);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [interests, setInterests] = useState<string[]>([]);
  const [city, setCity] = useState("");
  const [code, setCode] = useState("");
  const [needsCode, setNeedsCode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function toggleInterest(interest: string) {
    setInterests((prev) =>
      prev.includes(interest) ? prev.filter((value) => value !== interest) : [...prev, interest],
    );
  }

  async function finishSignUp() {
    const session = await signInWithPassword(email.trim(), password);
    adoptSession(session);
    try {
      await createProfile(session.idToken || session.accessToken, {
        displayName: displayName.trim(),
        city: city.trim(),
        interests,
      });
    } catch {
      // Profile may already exist or the API may be briefly unavailable; the profile page can create/update it.
    }
    router.replace(safeReturnUrl(returnUrl));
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

  const inputClass = "h-11 rounded-lg border-line bg-white px-3.5 text-[15px] focus-visible:border-terracotta focus-visible:ring-terracotta/30";

  if (!ready || session) {
    return <p className="px-5 py-16 text-center text-muted-text lg:px-16">Loading…</p>;
  }

  return (
    <div className="bg-canvas px-5 py-14 lg:py-20">
      <section className="mx-auto w-full max-w-[520px] rounded-2xl border border-line bg-white p-8 shadow-[0_2px_12px_rgba(28,21,16,0.08)] sm:p-10">
        <p className="text-xs font-bold tracking-[0.14em] text-terracotta uppercase">A seat for everyone</p>
        <h1 className="mt-3 font-display text-4xl font-bold text-ink">Find good company.</h1>
        <p className="mt-2 text-muted-text">Create a profile to request a place at a gathering near you.</p>

        <ol className="mt-8 flex items-center gap-2" aria-label="Sign up progress">
          {stepLabels.map((label, index) => {
            const stepNumber = index + 1;
            const state = stepNumber < step ? "done" : stepNumber === step ? "active" : "todo";
            return (
              <li key={label} className="flex flex-1 flex-col gap-1.5">
                <span className={cn("h-1.5 rounded-full", state === "todo" ? "bg-mist" : "bg-terracotta")} aria-hidden="true" />
                <span className={cn("text-xs font-semibold", state === "active" ? "text-terracotta" : "text-muted-text")}>
                  {stepNumber}. {label}
                </span>
              </li>
            );
          })}
        </ol>

        {step === 1 && (
          <form
            className="mt-8 flex flex-col gap-5"
            onSubmit={(event) => {
              event.preventDefault();
              setError(null);
              setStep(2);
            }}
          >
            <div className="flex flex-col gap-2">
              <Label htmlFor="displayName">Display name</Label>
              <Input id="displayName" required value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Alex Chen" autoComplete="name" className={inputClass} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="alex.chen@example.com" autoComplete="email" className={inputClass} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" className={inputClass} />
              <p className="text-xs text-muted-text">At least 8 characters with upper and lower case letters, a number, and a symbol.</p>
            </div>
            {error && (
              <p role="alert" className="rounded-xl bg-blush px-4 py-3 text-sm font-medium text-terracotta">
                {error}
              </p>
            )}
            <Button type="submit" className="h-12 self-start rounded-full bg-forest px-7 text-base font-semibold text-white transition hover:bg-forest-hover">
              Continue
              <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
            </Button>
          </form>
        )}

        {step === 2 && (
          <div className="mt-8">
            <h2 className="text-[15px] font-semibold text-ink">What are you into?</h2>
            <p className="mt-1 text-sm text-muted-text">Pick anything you like — you can change these later.</p>
            <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Interests">
              {interestOptions.map((interest) => {
                const selected = interests.includes(interest);
                return (
                  <button
                    key={interest}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleInterest(interest)}
                    className={cn(
                      "rounded-full border px-4 py-2 text-sm font-medium transition",
                      selected
                        ? "border-terracotta bg-terracotta text-white"
                        : "border-line bg-white text-ink hover:border-terracotta/50",
                    )}
                  >
                    {interest}
                  </button>
                );
              })}
            </div>
            <div className="mt-8 flex items-center justify-between">
              <button type="button" onClick={() => setStep(1)} className="flex items-center gap-1.5 text-sm font-semibold text-terracotta">
                <HugeiconsIcon icon={ArrowLeft01Icon} size={16} />
                Back
              </button>
              <Button type="button" onClick={() => setStep(3)} className="h-12 rounded-full bg-forest px-7 text-base font-semibold text-white transition hover:bg-forest-hover">
                Continue
                <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
              </Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <Label htmlFor="city">City</Label>
              <Input id="city" required value={city} onChange={(e) => setCity(e.target.value)} placeholder="London, UK" autoComplete="address-level2" className={inputClass} />
            </div>
            {needsCode && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="code">Confirmation code</Label>
                <Input id="code" required value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" className={inputClass} />
              </div>
            )}
            {error && (
              <p role="alert" className="rounded-xl bg-blush px-4 py-3 text-sm font-medium text-terracotta">
                {error}
              </p>
            )}
            <div className="flex items-center justify-between">
              <button type="button" onClick={() => setStep(2)} className="flex items-center gap-1.5 text-sm font-semibold text-terracotta">
                <HugeiconsIcon icon={ArrowLeft01Icon} size={16} />
                Back
              </button>
              <Button type="submit" disabled={busy} className="h-12 rounded-full bg-forest px-7 text-base font-semibold text-white transition hover:bg-forest-hover">
                {busy ? "Creating your profile…" : needsCode ? "Confirm and join" : "Create my profile"}
              </Button>
            </div>
          </form>
        )}

        <p className="mt-6 text-sm text-muted-text">
          Already have an account?{" "}
          <Link href={`/sign-in?returnUrl=${encodeURIComponent(returnUrl)}`} className="font-semibold text-terracotta underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
      </section>
    </div>
  );
}

export default function SignUpPage() {
  return (
    <Suspense fallback={<p className="px-5 py-16 text-center text-muted-text lg:px-16">Loading…</p>}>
      <SignUpContent />
    </Suspense>
  );
}
