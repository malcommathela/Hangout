"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { PlusSignIcon, Tick01Icon, Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useAuth } from "@/lib/auth";
import {
  ApiError,
  approveParticipation,
  cancelGathering,
  declineParticipation,
  getGathering,
  listGatheringParticipations,
  listGatherings,
} from "@/lib/api";
import { formatDateLabel, imageForActivity } from "@/lib/format";
import { loadHostedGatherings } from "@/lib/hosted";
import { Gathering, Participation } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusBadge } from "@/components/status-badge";
import { RequireAuth } from "@/components/require-auth";

function HostingDashboard() {
  const { validToken } = useAuth();
  const [gatherings, setGatherings] = useState<Gathering[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<"active" | "past">("active");
  const [nowMs] = useState(() => Date.now());
  const [requestsByGathering, setRequestsByGathering] = useState<Record<string, Participation[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyParticipation, setBusyParticipation] = useState<string | null>(null);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [justCreated] = useState(() => {
    if (typeof window === "undefined") return false;
    const created = window.sessionStorage.getItem("hh.justCreated") === "1";
    if (created) window.sessionStorage.removeItem("hh.justCreated");
    return created;
  });

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const token = await validToken();
        if (!token) throw new Error("Your session has expired. Please sign in again.");
        const hosted = await loadHostedGatherings(
          token,
          (id) => getGathering(id),
          (id) => listGatheringParticipations(token, id),
          () => listGatherings({ limit: 50 }),
        );
        if (cancelled) return;
        setGatherings(hosted);
        setSelectedId((prev) => prev ?? hosted[0]?.gatheringId ?? null);
        const entries = await Promise.all(
          hosted.map(async (g) => {
            try {
              const result = await listGatheringParticipations(token, g.gatheringId);
              return [g.gatheringId, result.participations] as const;
            } catch {
              return [g.gatheringId, [] as Participation[]] as const;
            }
          }),
        );
        if (!cancelled) setRequestsByGathering(Object.fromEntries(entries));
      } catch (err) {
        if (!cancelled) setError(err instanceof ApiError ? err.message : "Your hosted gatherings could not be loaded.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [validToken]);

  const visibleGatherings = gatherings.filter((g) =>
    tab === "active" ? new Date(g.startTime).getTime() >= nowMs : new Date(g.startTime).getTime() < nowMs,
  );
  const selected =
    visibleGatherings.find((g) => g.gatheringId === selectedId) ?? visibleGatherings[0] ?? null;
  const selectedRequests = selected ? (requestsByGathering[selected.gatheringId] ?? []) : [];

  async function actOnParticipation(participation: Participation, action: "approve" | "decline") {
    const token = await validToken();
    if (!token || !selected) return;
    setBusyParticipation(participation.participationId);
    setActionError(null);
    try {
      const result =
        action === "approve"
          ? await approveParticipation(token, selected.gatheringId, participation.participationId)
          : await declineParticipation(token, selected.gatheringId, participation.participationId);
      setRequestsByGathering((prev) => ({
        ...prev,
        [selected.gatheringId]: (prev[selected.gatheringId] ?? []).map((p) =>
          p.participationId === participation.participationId ? result.participation : p,
        ),
      }));
      if (action === "approve") {
        setGatherings((prev) =>
          prev.map((g) =>
            g.gatheringId === selected.gatheringId
              ? { ...g, confirmedCount: g.confirmedCount + 1 }
              : g,
          ),
        );
      }
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "That request could not be updated.");
    } finally {
      setBusyParticipation(null);
    }
  }

  async function onConfirmCancel() {
    const token = await validToken();
    if (!token || !selected) return;
    setActionError(null);
    try {
      const result = await cancelGathering(token, selected.gatheringId);
      setGatherings((prev) =>
        prev.map((g) => (g.gatheringId === selected.gatheringId ? result.gathering : g)),
      );
      setConfirmCancelOpen(false);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "This gathering could not be cancelled.");
      setConfirmCancelOpen(false);
    }
  }

  return (
    <div className="bg-canvas">
      <div className="mx-auto w-full max-w-[1440px] px-5 py-10 lg:px-28 lg:py-12">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.96px] text-terracotta uppercase">Make room for good company</p>
            <h1 className="mt-2 font-display text-5xl leading-[56px] tracking-[-1px] text-ink lg:text-[64px] lg:leading-[68px]">
              Hosting dashboard
            </h1>
            <p className="mt-2 text-muted-text">Manage your gatherings and welcome the people who want to join.</p>
          </div>
          <Button className="h-11 rounded-full bg-forest px-5 text-sm font-semibold text-paper hover:bg-forest-hover" render={<Link href="/create" />}>

              <HugeiconsIcon icon={PlusSignIcon} size={16} />
              Host a gathering
            
</Button>
        </div>

        {justCreated && (
          <p role="status" className="mt-6 flex items-center gap-2 rounded-[16px] bg-sage px-4 py-3.5 text-sm font-medium text-forest">
            <HugeiconsIcon icon={Tick01Icon} size={18} />
            Your gathering is published. Requests to join will appear here.
          </p>
        )}
        {actionError && (
          <p role="alert" className="mt-6 rounded-xl bg-blush px-4 py-3 text-sm font-medium text-terracotta">
            {actionError}
          </p>
        )}

        {loading ? (
          <div className="mt-8 grid gap-6 lg:grid-cols-[360px_1fr]" aria-label="Loading your gatherings">
            <Skeleton className="h-64 w-full rounded-[20px]" />
            <Skeleton className="h-64 w-full rounded-[20px]" />
          </div>
        ) : error ? (
          <div className="mt-8 rounded-[20px] border border-line bg-paper p-10 text-center" role="alert">
            <h2 className="font-display text-3xl text-ink">We couldn&apos;t load your gatherings.</h2>
            <p className="mt-2 text-muted-text">{error}</p>
          </div>
        ) : gatherings.length === 0 ? (
          <div className="mt-8 rounded-[20px] border border-line bg-paper p-10 text-center">
            <h2 className="font-display text-3xl text-ink">Nothing hosted yet.</h2>
            <p className="mt-2 text-muted-text">Host something small and welcoming — a coffee, a walk, a table for six.</p>
            <Button className="mt-6 rounded-full bg-forest text-paper hover:bg-forest-hover" render={<Link href="/create" />}>
Host a gathering
</Button>
          </div>
        ) : (
          <Tabs value={tab} onValueChange={(value) => setTab(value as "active" | "past")} className="mt-8">
            <TabsList variant="line" aria-label="Gathering period" className="mb-6 gap-6 border-b border-line">
              <TabsTrigger value="active" className="rounded-none px-1 pb-2.5 text-[15px] font-semibold text-muted-text data-active:text-terracotta data-active:shadow-[inset_0_-2px_0_#c4522a]">
                Active
              </TabsTrigger>
              <TabsTrigger value="past" className="rounded-none px-1 pb-2.5 text-[15px] font-semibold text-muted-text data-active:text-terracotta data-active:shadow-[inset_0_-2px_0_#c4522a]">
                Past
              </TabsTrigger>
            </TabsList>
          {visibleGatherings.length === 0 ? (
            <div className="rounded-xl border border-line bg-white p-10 text-center">
              <h2 className="font-display text-2xl font-bold text-ink">No {tab} gatherings</h2>
              <p className="mt-2 text-sm text-muted-text">
                {tab === "active" ? "You aren't hosting any upcoming gatherings. Create one to bring people together." : "Gatherings you hosted will appear here once their date has passed."}
              </p>
            </div>
          ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[380px_1fr]">
            <section aria-label="Your gatherings" className="rounded-xl border border-line bg-white p-5 shadow-[0_2px_12px_rgba(28,21,16,0.06)]">
              <h2 className="font-display text-[28px] leading-[34px] font-bold text-ink">Your gatherings</h2>
              <ul className="mt-4 flex flex-col gap-3">
                {visibleGatherings.map((gathering) => {
                  const requests = requestsByGathering[gathering.gatheringId] ?? [];
                  const pending = requests.filter((p) => p.status === "PENDING").length;
                  const isSelected = selected?.gatheringId === gathering.gatheringId;
                  return (
                    <li key={gathering.gatheringId}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(gathering.gatheringId)}
                        aria-pressed={isSelected}
                        className={cn(
                          "flex w-full items-center gap-3.5 rounded-xl border p-3 text-left transition",
                          isSelected
                            ? "border-sage bg-sage/60"
                            : "border-line bg-white hover:border-terracotta/40",
                        )}
                      >
                        <span className="relative size-16 shrink-0 overflow-hidden rounded-lg">
                          <Image src={imageForActivity(gathering.activityType, gathering.title)} alt="" fill sizes="64px" className="object-cover" />
                        </span>
                        <span className="min-w-0">
                          <span className="text-xs font-bold tracking-[0.96px] text-terracotta uppercase">
                            {formatDateLabel(gathering.startTime)}
                          </span>
                          <span className="mt-0.5 block truncate font-display text-xl leading-[24px] font-bold text-ink">{gathering.title}</span>
                          <span className="mt-0.5 block text-sm text-muted-text">
                            {gathering.confirmedCount} of {gathering.capacity} confirmed
                            {gathering.status === "CANCELLED" ? " · Cancelled" : pending > 0 ? ` · ${pending} pending` : " · Open"}
                          </span>
                        </span>
                        {pending > 0 && (
                          <span className="ml-auto flex shrink-0 items-center gap-1.5 rounded-full bg-blush px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-terracotta">
                            <span className="size-1.5 animate-pulse rounded-full bg-terracotta" aria-hidden="true" />
                            {pending} Pending
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>

            {selected && (
              <section aria-label="Selected gathering" className="rounded-[20px] border border-line bg-paper p-6 sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold tracking-[0.96px] text-terracotta uppercase">
                      {formatDateLabel(selected.startTime)}
                    </p>
                    <h2 className="mt-1 font-display text-[32px] leading-[38px] text-ink">{selected.title}</h2>
                    <p className="mt-1 text-sm text-muted-text">
                      {selected.venueName} · {selected.venueAddress}, {selected.city}
                    </p>
                  </div>
                  <StatusBadge status={selected.status} />
                </div>

                <div className="mt-6 border-t border-line pt-6">
                  <h3 className="font-display text-2xl text-ink">Participation requests</h3>
                  {selectedRequests.length === 0 ? (
                    <p className="mt-3 text-sm text-muted-text">No requests yet. When neighbors ask to join, their requests will appear here.</p>
                  ) : (
                    <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                      {selectedRequests.map((participation) => (
                        <li key={participation.participationId} className="rounded-[16px] border border-line bg-paper p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="font-semibold text-ink">A neighbor</p>
                              <p className="text-sm text-muted-text">
                                Requested {new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(new Date(participation.createdAt))}
                              </p>
                            </div>
                            <StatusBadge status={participation.status} />
                          </div>
                          {participation.status === "PENDING" ? (
                            <div className="mt-4 flex gap-2">
                              <Button
                                type="button"
                                disabled={busyParticipation === participation.participationId || selected.confirmedCount >= selected.capacity}
                                onClick={() => actOnParticipation(participation, "approve")}
                                className="h-10 flex-1 rounded-full bg-[#6b8f71] text-sm font-semibold text-white hover:bg-[#5d7d63] disabled:bg-mist disabled:text-muted-text"
                              >
                                {busyParticipation === participation.participationId ? "Working…" : "Approve"}
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                disabled={busyParticipation === participation.participationId}
                                onClick={() => actOnParticipation(participation, "decline")}
                                className="h-10 flex-1 rounded-full border-line bg-paper text-sm font-semibold text-forest"
                              >
                                Decline
                              </Button>
                            </div>
                          ) : (
                            <p className="mt-3 flex items-center gap-1.5 text-sm text-muted-text">
                              {participation.status === "APPROVED" ? (
                                <>
                                  <HugeiconsIcon icon={Tick01Icon} size={16} className="text-forest" /> Place confirmed
                                </>
                              ) : (
                                <>
                                  <HugeiconsIcon icon={Cancel01Icon} size={16} className="text-terracotta" /> Request declined
                                </>
                              )}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {selected.status === "OPEN" && (
                  <div className="mt-8 flex justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setConfirmCancelOpen(true)}
                      className="h-11 rounded-full border-line bg-paper px-5 text-sm font-semibold text-terracotta hover:bg-paper"
                    >
                      Cancel gathering
                    </Button>
                  </div>
                )}
              </section>
            )}
          </div>
          )}
          </Tabs>
        )}
        <Dialog open={confirmCancelOpen} onOpenChange={setConfirmCancelOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-display text-2xl text-ink">Cancel this gathering?</DialogTitle>
              <DialogDescription>
                {selected ? `"${selected.title}"` : "This gathering"} will be cancelled and removed from discovery. Neighbors who requested a place will see it as cancelled. This can&apos;t be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmCancelOpen(false)} className="rounded-full border-line text-forest">
                Keep it
              </Button>
              <Button onClick={onConfirmCancel} className="rounded-full bg-terracotta text-paper hover:bg-terracotta/90">
                Cancel gathering
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

export default function HostingPage() {
  return (
    <RequireAuth>
      <HostingDashboard />
    </RequireAuth>
  );
}
