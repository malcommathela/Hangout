"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight01Icon, Clock01Icon, HeartIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useAuth } from "@/lib/auth";
import {
  ApiError,
  getGathering,
  listGatheringParticipations,
  listGatherings,
  listMyParticipations,
} from "@/lib/api";
import { formatDateLabel, imageForActivity } from "@/lib/format";
import { loadHostedGatherings } from "@/lib/hosted";
import { getSavedIds } from "@/lib/saved";
import { Gathering, Participation } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/status-badge";
import { RequireAuth } from "@/components/require-auth";

interface JoinedRequest {
  participation: Participation;
  gathering: Gathering | null;
}

function statusLine(item: JoinedRequest): string {
  if (item.gathering?.status === "CANCELLED") return "Cancelled by the host";
  if (item.participation.status === "PENDING") return "Your request is being reviewed";
  if (item.participation.status === "APPROVED") return "Your place is confirmed";
  return "Your request wasn't accepted";
}

function MyGatheringsContent() {
  const [nowMs] = useState(() => Date.now());
  const { validToken, session } = useAuth();
  const [hosted, setHosted] = useState<Gathering[]>([]);
  const [joined, setJoined] = useState<JoinedRequest[]>([]);
  const [savedGatherings, setSavedGatherings] = useState<Gathering[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const token = await validToken();
        if (!token) throw new Error("Your session has expired. Please sign in again.");
        const [hostedList, mine] = await Promise.all([
          loadHostedGatherings(
            token,
            (id) => getGathering(id),
            (id) => listGatheringParticipations(token, id),
            () => listGatherings({ limit: 50 }),
          ),
          listMyParticipations(token),
        ]);
        const joinedList = await Promise.all(
          mine.participations.map(async (participation) => {
            try {
              const result = await getGathering(participation.gatheringId);
              return { participation, gathering: result.gathering };
            } catch {
              return { participation, gathering: null };
            }
          }),
        );
        const savedResults = await Promise.allSettled(getSavedIds().map((id) => getGathering(id)));
        const savedList = savedResults.flatMap((r) => (r.status === "fulfilled" ? [r.value.gathering] : []));
        if (!cancelled) {
          setHosted(hostedList);
          setJoined(joinedList);
          setSavedGatherings(savedList);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Your gatherings could not be loaded.");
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

  if (loading) {
    return (
      <div className="grid gap-6 lg:grid-cols-[380px_1fr]" aria-label="Loading your gatherings">
        <Skeleton className="h-64 w-full rounded-[20px]" />
        <Skeleton className="h-64 w-full rounded-[20px]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-[20px] border border-line bg-paper p-10 text-center" role="alert">
        <h2 className="font-display text-3xl text-ink">We couldn&apos;t load your gatherings.</h2>
        <p className="mt-2 text-muted-text">{error}</p>
      </div>
    );
  }

  const upcomingHosted = hosted.filter((g) => new Date(g.startTime).getTime() >= nowMs);
  const pastHosted = hosted.filter((g) => new Date(g.startTime).getTime() < nowMs);
  const upcomingJoined = joined.filter(
    (item) => !item.gathering || new Date(item.gathering.startTime).getTime() >= nowMs,
  );
  const pastJoined = joined.filter(
    (item) => item.gathering && new Date(item.gathering.startTime).getTime() < nowMs,
  );

  return (
    <Tabs defaultValue="upcoming">
      <TabsList aria-label="Gathering time period" className="mb-6 h-11 rounded-full bg-mist p-1">
        <TabsTrigger value="upcoming" className="rounded-full px-5 text-sm font-semibold data-active:bg-white data-active:text-terracotta data-active:shadow-sm">
          Upcoming
        </TabsTrigger>
        <TabsTrigger value="past" className="rounded-full px-5 text-sm font-semibold data-active:bg-white data-active:text-terracotta data-active:shadow-sm">
          Past
        </TabsTrigger>
        <TabsTrigger value="saved" className="rounded-full px-5 text-sm font-semibold data-active:bg-white data-active:text-terracotta data-active:shadow-sm">
          Saved
        </TabsTrigger>
      </TabsList>

      <TabsContent value="upcoming">
        <div className="grid items-start gap-6 lg:grid-cols-[380px_1fr]">
      <section aria-label="Gatherings you host" className="rounded-[20px] border border-line bg-paper p-5">
        <h2 className="font-display text-[28px] leading-[34px] text-ink">I&apos;m hosting</h2>
        {upcomingHosted.length === 0 ? (
          <div className="mt-4">
            <p className="text-sm text-muted-text">You aren&apos;t hosting anything yet.</p>
            <Button className="mt-4 rounded-full bg-forest text-paper hover:bg-forest-hover" render={<Link href="/create" />}>
Host a gathering
</Button>
          </div>
        ) : (
          <>
            <ul className="mt-4 flex flex-col gap-3">
              {upcomingHosted.map((gathering) => (
                <li key={gathering.gatheringId}>
                  <Link
                    href={`/gatherings/${gathering.gatheringId}`}
                    className="block rounded-[16px] bg-sage p-4 focus-visible:outline-2 focus-visible:outline-forest"
                  >
                    <span className="text-xs font-bold tracking-[0.96px] text-terracotta uppercase">
                      {formatDateLabel(gathering.startTime)}
                    </span>
                    <span className="mt-1 block font-display text-[22px] leading-[26px] text-ink">{gathering.title}</span>
                    <span className="mt-1 block text-sm text-muted-text">
                      {gathering.venueName} · {gathering.confirmedCount} of {gathering.capacity} confirmed
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/hosting" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-forest">
              Manage hosted gatherings
              <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
            </Link>
          </>
        )}
      </section>

      <section aria-label="Gatherings you requested to join" className="rounded-[20px] border border-line bg-paper p-5 sm:p-6">
        <h2 className="font-display text-[28px] leading-[34px] text-ink">I&apos;ve requested to join</h2>
        {upcomingJoined.length === 0 ? (
          <div className="mt-4">
            <p className="text-sm text-muted-text">No requests yet. Find a gathering that sounds like you.</p>
            <Button className="mt-4 rounded-full bg-forest text-paper hover:bg-forest-hover" render={<Link href="/discover" />}>
Discover gatherings
</Button>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {upcomingJoined.map(({ participation, gathering }) => {
              const displayStatus = gathering?.status === "CANCELLED" ? "CANCELLED" : participation.status;
              const content = (
                <>
                  <span className="relative size-16 shrink-0 overflow-hidden rounded-[12px]">
                    <Image
                      src={imageForActivity(gathering?.activityType ?? "", gathering?.title ?? "")}
                      alt=""
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-bold tracking-[0.96px] text-terracotta uppercase">
                      {gathering ? formatDateLabel(gathering.startTime) : "Gathering"}
                    </span>
                    <span className="block truncate font-display text-[22px] leading-[26px] text-ink">
                      {gathering?.title ?? "A gathering"}
                    </span>
                    <span className="block text-sm text-muted-text">
                      {gathering ? `${gathering.venueName} · ` : ""}
                      {statusLine({ participation, gathering })}
                    </span>
                    {gathering && new Date(gathering.startTime).getTime() >= nowMs && (
                      <span className="mt-0.5 flex items-center gap-1 text-xs font-medium text-terracotta">
                        <HugeiconsIcon icon={Clock01Icon} size={14} />
                        In {Math.max(0, Math.ceil((new Date(gathering.startTime).getTime() - nowMs) / 86_400_000))} day{Math.ceil((new Date(gathering.startTime).getTime() - nowMs) / 86_400_000) === 1 ? "" : "s"}
                      </span>
                    )}
                  </span>
                  <StatusBadge status={displayStatus} className="shrink-0" />
                </>
              );
              return (
                <li key={participation.participationId}>
                  {gathering ? (
                    <Link href={`/gatherings/${gathering.gatheringId}`} className="flex items-center gap-4 py-4 focus-visible:outline-2 focus-visible:outline-forest">
                      {content}
                    </Link>
                  ) : (
                    <div className="flex items-center gap-4 py-4">{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
        </div>
      </TabsContent>

      <TabsContent value="past">
        {pastJoined.length === 0 && pastHosted.length === 0 ? (
          <div className="rounded-xl border border-line bg-white p-10 text-center">
            <h2 className="font-display text-2xl font-bold text-ink">No past gatherings yet</h2>
            <p className="mt-2 text-sm text-muted-text">Gatherings you attend or host will appear here once their date has passed.</p>
            <Button render={<Link href="/discover" />} className="mt-5 rounded-full bg-forest text-white hover:bg-forest-hover">
              Discover gatherings
            </Button>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {pastHosted.map((gathering) => (
              <li key={`hosted-${gathering.gatheringId}`}>
                <Link href={`/gatherings/${gathering.gatheringId}`} className="flex items-center justify-between gap-4 rounded-xl border border-line bg-white p-4">
                  <span>
                    <span className="block text-xs font-bold tracking-[0.96px] text-terracotta uppercase">{formatDateLabel(gathering.startTime)}</span>
                    <span className="mt-0.5 block font-display text-xl font-bold text-ink">{gathering.title}</span>
                    <span className="text-sm text-muted-text">You hosted · {gathering.venueName}</span>
                  </span>
                  <StatusBadge status={gathering.status} />
                </Link>
              </li>
            ))}
            {pastJoined.map(({ participation, gathering }) => (
              <li key={`joined-${participation.participationId}`}>
                <Link href={`/gatherings/${participation.gatheringId}`} className="flex items-center justify-between gap-4 rounded-xl border border-line bg-white p-4">
                  <span>
                    <span className="block text-xs font-bold tracking-[0.96px] text-terracotta uppercase">
                      {gathering ? formatDateLabel(gathering.startTime) : "Gathering"}
                    </span>
                    <span className="mt-0.5 block font-display text-xl font-bold text-ink">{gathering?.title ?? "A gathering"}</span>
                    <span className="text-sm text-muted-text">{statusLine({ participation, gathering })}</span>
                  </span>
                  <StatusBadge status={gathering?.status === "CANCELLED" ? "CANCELLED" : participation.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </TabsContent>

      <TabsContent value="saved">
        {savedGatherings.length === 0 ? (
          <div className="rounded-xl border border-line bg-white px-6 py-20 text-center">
            <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-blush text-terracotta">
              <HugeiconsIcon icon={HeartIcon} size={28} />
            </span>
            <h2 className="mt-5 font-display text-2xl font-bold text-ink">No saved gatherings</h2>
            <p className="mx-auto mt-2 max-w-[420px] text-sm text-muted-text">
              Save gatherings you&apos;re interested in to easily find them later.
            </p>
            <Button render={<Link href="/discover" />} className="mt-6 rounded-full bg-forest text-white hover:bg-forest-hover">
              Discover Gatherings
            </Button>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {savedGatherings.map((gathering) => (
              <li key={gathering.gatheringId}>
                <Link href={`/gatherings/${gathering.gatheringId}`} className="flex items-center justify-between gap-4 rounded-xl border border-line bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(28,21,16,0.12)]">
                  <span className="flex min-w-0 items-center gap-4">
                    <span className="relative size-16 shrink-0 overflow-hidden rounded-lg">
                      <Image src={imageForActivity(gathering.activityType, gathering.title)} alt="" fill sizes="64px" className="object-cover" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-bold tracking-[0.96px] text-terracotta uppercase">{formatDateLabel(gathering.startTime)}</span>
                      <span className="mt-0.5 block truncate font-display text-xl font-bold text-ink">{gathering.title}</span>
                      <span className="block text-sm text-muted-text">{gathering.venueName} · {gathering.city}</span>
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="rounded-full bg-blush px-3.5 py-1.5 text-xs font-semibold text-terracotta">Request to join</span>
                    <HugeiconsIcon icon={HeartIcon} size={20} className="fill-terracotta text-terracotta" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </TabsContent>
    </Tabs>
  );
}

export default function MyGatheringsPage() {
  return (
    <RequireAuth>
      <div className="bg-canvas">
        <div className="mx-auto w-full max-w-[1440px] px-5 py-10 lg:px-28 lg:py-12">
          <p className="text-xs font-bold tracking-[0.96px] text-terracotta uppercase">Your social calendar</p>
          <h1 className="mt-2 font-display text-5xl leading-[56px] tracking-[-1px] text-ink lg:text-[64px] lg:leading-[68px]">
            My gatherings
          </h1>
          <p className="mt-2 text-muted-text">Keep track of what you&apos;re hosting and the places you&apos;ve requested.</p>
          <div className="mt-8">
            <MyGatheringsContent />
          </div>
        </div>
      </div>
    </RequireAuth>
  );
}
