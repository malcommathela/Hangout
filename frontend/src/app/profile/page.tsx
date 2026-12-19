"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight01Icon, Location01Icon, Tick01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useAuth } from "@/lib/auth";
import {
  ApiError,
  createProfile,
  getGathering,
  getProfile,
  listGatheringParticipations,
  listGatherings,
  listMyParticipations,
  updateProfile,
} from "@/lib/api";
import { formatDateLabel } from "@/lib/format";
import { loadHostedGatherings } from "@/lib/hosted";
import { Gathering, UserProfile } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { RequireAuth } from "@/components/require-auth";

function ProfileContent() {
  const [nowMs] = useState(() => Date.now());
  const { validToken, session, signOut } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileMissing, setProfileMissing] = useState(false);
  const [hosted, setHosted] = useState<Gathering[]>([]);
  const [attendedCount, setAttendedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [city, setCity] = useState("");
  const [interestsText, setInterestsText] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const token = await validToken();
        if (!token) throw new Error("Your session has expired. Please sign in again.");
        const [profileResult, hostedList, participationsResult] = await Promise.allSettled([
          getProfile(token),
          loadHostedGatherings(
            token,
            (id) => getGathering(id),
            (id) => listGatheringParticipations(token, id),
            () => listGatherings({ limit: 50 }),
          ),
          listMyParticipations(token),
        ]);
        if (participationsResult.status === "fulfilled") {
          setAttendedCount(participationsResult.value.participations.filter((p) => p.status === "APPROVED").length);
        }
        if (cancelled) return;
        if (profileResult.status === "fulfilled") {
          setProfile(profileResult.value.profile);
          setDisplayName(profileResult.value.profile.displayName);
          setCity(profileResult.value.profile.city);
          setInterestsText(profileResult.value.profile.interests.join(", "));
        } else {
          const err = profileResult.reason;
          if (err instanceof ApiError && err.status === 404) {
            setProfileMissing(true);
          } else {
            throw err;
          }
        }
        if (hostedList.status === "fulfilled") setHosted(hostedList.value);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Your profile could not be loaded.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    if (session) void load();
    return () => {
      cancelled = true;
    };
  }, [session, validToken]);

  async function onSave(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const token = await validToken();
      if (!token) throw new Error("Your session has expired. Please sign in again.");
      const interests = interestsText.split(",").map((value) => value.trim()).filter(Boolean);
      const result = profileMissing
        ? await createProfile(token, { displayName: displayName.trim(), city: city.trim(), interests })
        : await updateProfile(token, { displayName: displayName.trim(), city: city.trim(), interests });
      setProfile(result.profile);
      setProfileMissing(false);
      setEditing(false);
      setSaved(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Your profile could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div aria-label="Loading profile">
        <Skeleton className="h-44 w-full rounded-[24px]" />
        <div className="mt-6 grid gap-6 lg:grid-cols-[420px_1fr]">
          <Skeleton className="h-56 w-full rounded-[20px]" />
          <Skeleton className="h-56 w-full rounded-[20px]" />
        </div>
      </div>
    );
  }

  if (error && !profile && !profileMissing) {
    return (
      <div className="rounded-[20px] border border-line bg-paper p-10 text-center" role="alert">
        <h2 className="font-display text-3xl text-ink">We couldn&apos;t load your profile.</h2>
        <p className="mt-2 text-muted-text">{error}</p>
      </div>
    );
  }

  return (
    <div>
      <section className="flex flex-col items-start gap-6 rounded-[24px] bg-sage px-6 py-8 sm:flex-row sm:items-center sm:px-10">
        <span
          aria-hidden="true"
          className="flex size-[110px] shrink-0 items-center justify-center rounded-full bg-forest font-display text-4xl font-bold text-paper"
        >
          {(profile?.displayName ?? "Y").trim().charAt(0).toUpperCase() || "Y"}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold tracking-[0.96px] text-forest uppercase">Hello, neighbor</p>
          <h1 className="mt-1 font-display text-5xl leading-[56px] text-ink">{profile?.displayName ?? "Your profile"}</h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-ink/80">
            <HugeiconsIcon icon={Location01Icon} size={16} />
            {profile?.city ?? "Add your city"}
            {profile && (
              <>
                {" · Member since "}
                {new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric" }).format(new Date(profile.createdAt))}
              </>
            )}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setEditing((value) => !value);
              setSaved(false);
            }}
            className="h-11 rounded-full border-line bg-paper px-5 text-sm font-semibold text-forest"
          >
            {editing ? "Cancel" : "Edit profile"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={signOut}
            className="h-11 rounded-full border-line bg-paper px-5 text-sm font-semibold text-terracotta"
          >
            Sign out
          </Button>
        </div>
      </section>

      <section aria-label="Your stats" className="mt-6 grid grid-cols-3 border-y border-line py-8 text-center">
        <div>
          <p className="font-display text-3xl font-bold text-ink">{attendedCount}</p>
          <p className="mt-1 text-sm text-muted-text">Gatherings Attended</p>
        </div>
        <div className="border-x border-line">
          <p className="font-display text-3xl font-bold text-ink">{hosted.length}</p>
          <p className="mt-1 text-sm text-muted-text">Gatherings Hosted</p>
        </div>
        <div>
          <p className="font-display text-3xl font-bold text-ink">
            {profile ? Math.max(1, Math.floor((nowMs - new Date(profile.createdAt).getTime()) / 86_400_000) + 1) : "—"}
          </p>
          <p className="mt-1 text-sm text-muted-text">Days Active</p>
        </div>
      </section>

      {saved && (
        <p role="status" className="mt-5 flex items-center gap-2 rounded-[16px] bg-sage px-4 py-3.5 text-sm font-medium text-forest">
          <HugeiconsIcon icon={Tick01Icon} size={18} />
          Profile saved.
        </p>
      )}
      {error && profile && (
        <p role="alert" className="mt-5 rounded-xl bg-blush px-4 py-3 text-sm font-medium text-terracotta">
          {error}
        </p>
      )}

      {editing || profileMissing ? (
        <section className="mt-6 rounded-[20px] border border-line bg-paper p-6 sm:p-8" aria-label={profileMissing ? "Create your profile" : "Edit your profile"}>
          <h2 className="font-display text-[28px] leading-[34px] text-ink">
            {profileMissing ? "Create your profile" : "Edit your profile"}
          </h2>
          {profileMissing && (
            <p className="mt-2 text-sm text-muted-text">Add a display name and city so hosts and neighbors know who you are.</p>
          )}
          <form onSubmit={onSave} className="mt-6 flex max-w-[560px] flex-col gap-5">
            <div className="flex flex-col gap-2">
              <Label htmlFor="displayName">Display name</Label>
              <Input id="displayName" required value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="h-11 rounded-xl border-line bg-paper px-3.5" />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="city">City</Label>
              <Input id="city" required value={city} onChange={(e) => setCity(e.target.value)} className="h-11 rounded-xl border-line bg-paper px-3.5" />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="interests">Interests</Label>
              <Input id="interests" value={interestsText} onChange={(e) => setInterestsText(e.target.value)} placeholder="Coffee, walks, board games" className="h-11 rounded-xl border-line bg-paper px-3.5" />
              <p className="text-xs text-muted-text">Separate interests with commas.</p>
            </div>
            <Button type="submit" disabled={busy} className="h-11 self-start rounded-full bg-forest px-6 text-sm font-semibold text-paper hover:bg-forest-hover">
              {busy ? "Saving…" : "Save profile"}
            </Button>
          </form>
        </section>
      ) : null}

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[420px_1fr]">
        <section aria-label="About you" className="rounded-[20px] border border-line bg-paper p-6">
          <h2 className="font-display text-[28px] leading-[34px] text-ink">A little about me</h2>
          <p className="mt-3 text-[15px] leading-6 text-muted-text">
            {profile
              ? `A neighbor in ${profile.city}, here for small gatherings and good conversation.`
              : "Your profile details will appear here once you save them."}
          </p>
          <h3 className="mt-6 border-t border-line pt-5 font-display text-[22px] text-ink">Interests</h3>
          {profile && profile.interests.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {profile.interests.map((interest) => (
                <li key={interest} className="rounded-full border border-line bg-paper px-3.5 py-1.5 text-sm font-medium text-ink">
                  {interest}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-muted-text">No interests listed yet — add a few when you edit your profile.</p>
          )}
        </section>

        <section aria-label="Gatherings you host" className="rounded-[20px] border border-line bg-paper p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-[28px] leading-[34px] text-ink">Hosted gatherings</h2>
            <Link href="/hosting" className="flex items-center gap-1.5 text-sm font-semibold text-forest">
              Manage gatherings
              <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
            </Link>
          </div>
          {hosted.length === 0 ? (
            <p className="mt-4 text-sm text-muted-text">You haven&apos;t hosted a gathering yet.</p>
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {hosted.map((gathering, index) => (
                <li key={gathering.gatheringId}>
                  <Link
                    href={`/gatherings/${gathering.gatheringId}`}
                    className={`block rounded-[16px] border p-4 focus-visible:outline-2 focus-visible:outline-forest ${index === 0 ? "border-sage bg-sage" : "border-line bg-paper"}`}
                  >
                    <span className="text-xs font-bold tracking-[0.96px] text-terracotta uppercase">
                      {formatDateLabel(gathering.startTime)}
                    </span>
                    <span className="mt-1 block font-display text-2xl leading-[28px] text-ink">{gathering.title}</span>
                    <span className="mt-1 block text-sm text-muted-text">
                      {gathering.venueName} · {gathering.confirmedCount} of {gathering.capacity} confirmed
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <RequireAuth>
      <div className="bg-canvas">
        <div className="mx-auto w-full max-w-[1440px] px-5 py-10 lg:px-28 lg:py-12">
          <ProfileContent />
        </div>
      </div>
    </RequireAuth>
  );
}
