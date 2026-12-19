"use client";

import { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft01Icon,
  Calendar01Icon,
  HeartIcon,
  Location01Icon,
  ShieldUserIcon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useAuth } from "@/lib/auth";
import {
  ApiError,
  getGathering,
  listGatheringParticipations,
  listGatherings,
  listMyParticipations,
  requestParticipation,
} from "@/lib/api";
import { GatheringCard } from "@/components/gathering-card";
import { formatLongDate, formatTimeRange, imageForActivity } from "@/lib/format";
import { getHostedIds } from "@/lib/hosted";
import { isSavedId, toggleSavedId } from "@/lib/saved";
import { Gathering, Participation } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/status-badge";

function downloadCalendarFile(gathering: Gathering): void {
  const start = new Date(gathering.startTime);
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const escape = (v: string) => v.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Holiday Hangout//Gatherings//EN",
    "BEGIN:VEVENT",
    `UID:${gathering.gatheringId}@holidayhangout.local`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${escape(gathering.title)}`,
    `LOCATION:${escape(`${gathering.venueName}, ${gathering.venueAddress}`)}`,
    `DESCRIPTION:${escape(gathering.description)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${gathering.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.ics`;
  link.click();
  URL.revokeObjectURL(url);
}

function GatheringDetailsContent() {
  const params = useParams<{ id: string }>();
  const gatheringId = params.id;
  const { session, ready, validToken } = useAuth();
  const [gathering, setGathering] = useState<Gathering | null>(null);
  const [mine, setMine] = useState<Participation | null>(null);
  const [related, setRelated] = useState<Gathering[]>([]);
  const [saved, setSaved] = useState(false);
  const [isHost, setIsHost] = useState(false);
  const [hostRequests, setHostRequests] = useState<Participation[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const result = await getGathering(gatheringId);
        if (cancelled) return;
        setGathering(result.gathering);
        setSaved(isSavedId(gatheringId));
        listGatherings({ limit: 12 })
          .then((list) => {
            if (cancelled) return;
            const others = list.gatherings.filter((g) => g.gatheringId !== gatheringId);
            const sameCategory = others.filter((g) => g.activityType === result.gathering.activityType);
            const rest = others.filter((g) => g.activityType !== result.gathering.activityType);
            setRelated([...sameCategory, ...rest].slice(0, 3));
          })
          .catch(() => undefined);
        if (session) {
          const token = await validToken();
          if (token && !cancelled) {
            const tracked = getHostedIds().includes(gatheringId);
            if (tracked) {
              setIsHost(true);
              listGatheringParticipations(token, gatheringId)
                .then((r) => !cancelled && setHostRequests(r.participations))
                .catch(() => undefined);
            } else {
              try {
                const requests = await listGatheringParticipations(token, gatheringId);
                if (!cancelled) {
                  setIsHost(true);
                  setHostRequests(requests.participations);
                }
              } catch {
                // Not the host — expected for participants.
              }
            }
            if (!cancelled) {
              listMyParticipations(token)
                .then((r) => {
                  if (!cancelled) {
                    setMine(r.participations.find((p) => p.gatheringId === gatheringId) ?? null);
                  }
                })
                .catch(() => undefined);
            }
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "This gathering could not be loaded.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    if (ready) void load();
    return () => {
      cancelled = true;
    };
  }, [gatheringId, session, ready, validToken]);

  async function onRequest() {
    const token = await validToken();
    if (!token) return;
    setBusy(true);
    setActionError(null);
    try {
      const result = await requestParticipation(token, gatheringId);
      setMine(result.participation);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Your request could not be sent.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-[1216px] px-5 py-10 lg:px-28" aria-label="Loading gathering">
        <Skeleton className="h-[380px] w-full rounded-[24px]" />
        <Skeleton className="mt-8 h-12 w-2/3" />
        <Skeleton className="mt-4 h-5 w-1/2" />
      </div>
    );
  }

  if (error || !gathering) {
    return (
      <div className="mx-auto w-full max-w-[1216px] px-5 py-16 text-center lg:px-28">
        <h1 className="font-display text-4xl text-ink">We couldn&apos;t find that gathering.</h1>
        <p className="mt-3 text-muted-text">{error ?? "It may have been cancelled or removed."}</p>
        <Button className="mt-6 rounded-full bg-forest text-paper hover:bg-forest-hover" render={<Link href="/discover" />}>
Back to discover
</Button>
      </div>
    );
  }

  const left = Math.max(gathering.capacity - gathering.confirmedCount, 0);
  const isCancelled = gathering.status === "CANCELLED";
  const pendingCount = hostRequests?.filter((p) => p.status === "PENDING").length ?? 0;

  return (
    <div className="bg-canvas">
      <div className="relative h-[350px] w-full md:h-[500px]">
        <Image
          src={imageForActivity(gathering.activityType, gathering.title)}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <Link
          href="/discover"
          aria-label="Back to discover"
          className="absolute top-4 left-4 z-10 flex size-10 items-center justify-center rounded-full bg-white/90 text-ink shadow backdrop-blur transition hover:bg-white focus-visible:outline-2 focus-visible:outline-forest lg:left-10"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} size={20} />
        </Link>
      </div>

      <div className="mx-auto w-full max-w-[1280px] px-5 pb-16 lg:px-10">
        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_380px]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex rounded-full bg-butter px-3 py-1 text-xs font-bold tracking-[0.96px] text-ink uppercase">
                {gathering.activityType}
              </span>
              <StatusBadge status={gathering.status} />
            </div>
            <h1 className="mt-4 font-display text-4xl leading-[48px] tracking-[-1px] text-ink sm:text-[56px] sm:leading-[60px]">
              {gathering.title}
            </h1>
            <p className="mt-4 max-w-[640px] text-base leading-6 text-muted-text">{gathering.description}</p>

            <h2 className="mt-10 font-display text-2xl font-bold text-ink">About your host</h2>
            <div className="mt-3 flex max-w-md items-center gap-3 rounded-xl bg-mist p-6">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-sage text-forest">
                <HugeiconsIcon icon={UserGroupIcon} size={22} />
              </span>
              <span className="text-[15px] text-ink">
                <span className="font-semibold">Hosted by a neighbor</span>
                <span className="block text-sm text-muted-text">A local host in {gathering.city} · details are shared after your place is confirmed</span>
              </span>
            </div>

            {isHost && hostRequests && hostRequests.filter((p) => p.status === "APPROVED").length > 0 && (
              <>
                <h2 className="mt-10 font-display text-2xl font-bold text-ink">Who&apos;s going</h2>
                <div className="mt-3 flex items-center gap-3">
                  <div className="flex -space-x-2.5">
                    {hostRequests
                      .filter((p) => p.status === "APPROVED")
                      .slice(0, 8)
                      .map((p) => (
                        <span key={p.participationId} className="flex size-10 items-center justify-center rounded-full border-2 border-canvas bg-sage text-forest">
                          <HugeiconsIcon icon={UserGroupIcon} size={16} />
                        </span>
                      ))}
                  </div>
                  <p className="text-sm text-muted-text">
                    {hostRequests.filter((p) => p.status === "APPROVED").length} confirmed
                  </p>
                </div>
              </>
            )}

            <h2 className="mt-10 font-display text-[28px] leading-[34px] text-ink">A little about the evening</h2>
            <p className="mt-3 max-w-[640px] leading-6 text-muted-text">{gathering.description}</p>

            <p className="mt-6 flex max-w-[640px] items-center gap-2.5 rounded-[16px] bg-sage px-4 py-3.5 text-sm font-medium text-forest">
              <HugeiconsIcon icon={ShieldUserIcon} size={18} className="shrink-0" />
              Coming solo? Most people do. Your host will be there to welcome you.
            </p>
          </div>

          <aside className="h-fit rounded-xl border border-line bg-white p-6 shadow-[0_2px_12px_rgba(28,21,16,0.08)] lg:sticky lg:top-24">
            <ul className="flex flex-col gap-5">
              <li className="flex gap-2.5">
                <HugeiconsIcon icon={Calendar01Icon} size={18} className="mt-0.5 shrink-0 text-terracotta" />
                <span>
                  <span className="block text-sm font-semibold text-ink">Date &amp; Time</span>
                  <span className="block text-sm text-muted-text">
                    {formatLongDate(gathering.startTime)} at {formatTimeRange(gathering.startTime).split("–")[0]}
                  </span>
                </span>
              </li>
              <li className="flex gap-2.5">
                <HugeiconsIcon icon={Location01Icon} size={18} className="mt-0.5 shrink-0 text-terracotta" />
                <span>
                  <span className="block text-sm font-semibold text-ink">Location</span>
                  <span className="block text-sm text-muted-text">{gathering.venueName} · {gathering.venueAddress}</span>
                </span>
              </li>
              <li className="flex gap-2.5">
                <HugeiconsIcon icon={UserGroupIcon} size={18} className="mt-0.5 shrink-0 text-terracotta" />
                <span>
                  <span className="block text-sm font-semibold text-ink">Capacity</span>
                  <span className="block text-sm text-muted-text">
                    {left > 0 ? `${left} spots left (out of ${gathering.capacity})` : `Gathering full (out of ${gathering.capacity})`}
                  </span>
                </span>
              </li>
            </ul>

            <div className="mt-6 border-t border-line pt-5">
              {isCancelled ? (
                <>
                  <StatusBadge status="CANCELLED" />
                  <p className="mt-3 text-sm text-muted-text">This gathering was cancelled by its host.</p>
                </>
              ) : isHost ? (
                <>
                  <p className="text-sm font-semibold text-forest">You&apos;re hosting this gathering.</p>
                  <p className="mt-1 text-sm text-muted-text">
                    {pendingCount > 0 ? `${pendingCount} request${pendingCount === 1 ? "" : "s"} waiting for your reply.` : "No requests are waiting right now."}
                  </p>
                  <Button className="mt-4 h-11 w-full rounded-full bg-forest text-sm font-semibold text-paper hover:bg-forest-hover" render={<Link href="/hosting" />}>
Manage requests
</Button>
                </>
              ) : mine ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-ink">Status</span>
                    {mine.status === "APPROVED" ? (
                      <span className="rounded-full bg-[#6b8f71] px-2.5 py-1 text-xs font-semibold text-white">Approved</span>
                    ) : (
                      <StatusBadge status={mine.status} />
                    )}
                  </div>
                  <p className="mt-2 text-sm text-muted-text">
                    {mine.status === "PENDING" && "The host will review your request before your place is confirmed."}
                    {mine.status === "APPROVED" && "You're in! Your place at this gathering is confirmed."}
                    {mine.status === "DECLINED" && "The host wasn't able to accept this request. Other gatherings may fit better."}
                  </p>
                  <Button disabled className="mt-4 h-11 w-full rounded-full bg-mist text-sm font-semibold text-muted-text">
                    {mine.status === "PENDING" ? "Request sent" : mine.status === "APPROVED" ? "Place confirmed" : "Request declined"}
                  </Button>
                  {mine.status === "APPROVED" && (
                    <Button
                      type="button"
                      onClick={() => downloadCalendarFile(gathering)}
                      className="mt-3 h-11 w-full rounded-full bg-[#6b8f71] text-sm font-semibold text-white hover:bg-[#5d7d63]"
                    >
                      <HugeiconsIcon icon={Calendar01Icon} size={18} />
                      Add to Calendar
                    </Button>
                  )}
                </>
              ) : session ? (
                <>
                  <Button
                    type="button"
                    disabled={busy || left === 0}
                    onClick={onRequest}
                    className="h-11 w-full rounded-full bg-forest text-sm font-semibold text-paper hover:bg-forest-hover disabled:bg-mist disabled:text-muted-text"
                  >
                    {busy ? "Sending request…" : left === 0 ? "Gathering is full" : "Request to join"}
                  </Button>
                  <p className="mt-3 text-sm text-muted-text">Your host will review your request before your place is confirmed.</p>
                </>
              ) : (
                <>
                  <Button className="h-11 w-full rounded-full bg-forest text-sm font-semibold text-paper hover:bg-forest-hover" render={<Link href={`/sign-in?returnUrl=${encodeURIComponent(`/gatherings/${gatheringId}`)}`} />}>
Sign in to request a place
</Button>
                  <p className="mt-3 text-sm text-muted-text">Your host will review your request before your place is confirmed.</p>
                </>
              )}
              {actionError && (
                <p role="alert" className="mt-3 rounded-xl bg-blush px-4 py-3 text-sm font-medium text-terracotta">
                  {actionError}
                </p>
              )}
              <Button
                type="button"
                variant="outline"
                aria-pressed={saved}
                onClick={() => {
                  toggleSavedId(gathering.gatheringId);
                  setSaved(isSavedId(gathering.gatheringId));
                }}
                className="mt-3 h-11 w-full rounded-full border-line bg-white text-sm font-semibold text-terracotta"
              >
                <HugeiconsIcon icon={HeartIcon} size={18} className={saved ? "fill-terracotta" : undefined} />
                {saved ? "Saved" : "Save for later"}
              </Button>
            </div>
          </aside>
        </div>

        {related.length > 0 && (
          <section aria-label="Related gatherings" className="mt-16 border-t border-line pt-12">
            <h2 className="font-display text-3xl font-bold text-ink">More gatherings you might like</h2>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <GatheringCard key={item.gatheringId} gathering={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default function GatheringDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-[1216px] px-5 py-10 lg:px-28" aria-label="Loading gathering">
          <Skeleton className="h-[380px] w-full rounded-[24px]" />
          <Skeleton className="mt-8 h-12 w-2/3" />
        </div>
      }
    >
      <GatheringDetailsContent />
    </Suspense>
  );
}
