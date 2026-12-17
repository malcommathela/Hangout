"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight01Icon,
  Calendar01Icon,
  Location01Icon,
  Search01Icon,
  SparklesIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { ApiError, listGatherings } from "@/lib/api";
import { formatDateLabel, imageForActivity } from "@/lib/format";
import { Gathering } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { GatheringCard } from "@/components/gathering-card";

const activities = ["All activities", "Food & drink", "Coffee", "Outdoors", "Arts & culture"];

function nextWeekendFrom(): string {
  const now = new Date();
  const day = now.getDay();
  const untilFriday = (5 - day + 7) % 7;
  const friday = new Date(now);
  friday.setDate(now.getDate() + (untilFriday === 0 && now.getHours() >= 17 ? 7 : untilFriday));
  friday.setHours(0, 0, 0, 0);
  return friday.toISOString();
}

export default function DiscoverPage() {
  const [city, setCity] = useState("");
  const [search, setSearch] = useState("");
  const [activity, setActivity] = useState("All activities");
  const [when, setWhen] = useState("any");
  const [appliedCity, setAppliedCity] = useState("");
  const [gatherings, setGatherings] = useState<Gathering[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const result = await listGatherings({
          city: appliedCity || undefined,
          activityType: activity === "All activities" ? undefined : activity,
          from: when === "weekend" ? nextWeekendFrom() : undefined,
          limit: 50,
        });
        if (!cancelled) setGatherings(result.gatherings);
      } catch (err) {
        if (!cancelled) {
          setGatherings([]);
          setError(err instanceof ApiError ? err.message : "Gatherings could not be loaded.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [appliedCity, activity, when, reloadKey]);

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return gatherings;
    return gatherings.filter((g) =>
      [g.title, g.venueName, g.city, g.activityType].some((field) => field.toLowerCase().includes(needle)),
    );
  }, [gatherings, search]);

  const featured = visible[0];
  const rest = visible.slice(1);
  const placeLabel = appliedCity ? `in ${appliedCity}` : "near you";

  return (
    <div className="bg-canvas">
      <section className="px-5 pt-11 pb-7 lg:px-28">
        <div className="mx-auto flex w-full max-w-[1216px] flex-col gap-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-[7px]">
              <p className="text-xs font-bold tracking-[0.96px] text-terracotta uppercase">The neighborhood social club</p>
              <h1 className="font-display text-5xl leading-[56px] tracking-[-1.92px] text-ink lg:text-[64px] lg:leading-[68px]">
                Good company, close by.
              </h1>
              <p className="text-base leading-6 text-muted-text">
                Find a small gathering{appliedCity ? ` in ${appliedCity}` : " nearby"}, meet a few new faces, and feel more at home.
              </p>
            </div>
            <label className="flex h-11 items-center gap-2 rounded-full border border-line bg-paper px-4 text-sm font-semibold text-forest">
              <HugeiconsIcon icon={Location01Icon} size={20} />
              <input
                aria-label="City"
                value={city}
                onChange={(event) => setCity(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") setAppliedCity(city.trim());
                }}
                placeholder="London, UK"
                className="w-28 bg-transparent outline-none placeholder:text-forest"
              />
            </label>
          </div>

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <label className="flex h-[50px] flex-1 items-center gap-2.5 rounded-xl border border-line bg-paper px-4">
              <HugeiconsIcon icon={Search01Icon} size={20} className="shrink-0 text-muted-text" />
              <input
                aria-label="Search gatherings"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search gatherings"
                className="w-full bg-transparent text-sm outline-none placeholder:text-muted-text"
              />
            </label>
            <label className="flex h-[50px] items-center gap-2.5 rounded-xl border border-line bg-paper px-4 lg:w-[180px]">
              <HugeiconsIcon icon={Location01Icon} size={20} className="shrink-0 text-muted-text" />
              <input
                aria-label="City filter"
                value={city}
                onChange={(event) => setCity(event.target.value)}
                placeholder="London"
                className="w-full bg-transparent text-sm outline-none placeholder:text-muted-text"
              />
            </label>
            <label className="flex h-[50px] items-center gap-2.5 rounded-xl border border-line bg-paper px-4 lg:w-[180px]">
              <HugeiconsIcon icon={Calendar01Icon} size={20} className="shrink-0 text-muted-text" />
              <select
                aria-label="Date filter"
                value={when}
                onChange={(event) => setWhen(event.target.value)}
                className="w-full bg-transparent text-sm outline-none"
              >
                <option value="any">Any date</option>
                <option value="weekend">This weekend</option>
              </select>
            </label>
            <Button
              type="button"
              onClick={() => setAppliedCity(city.trim())}
              className="h-[50px] rounded-full bg-forest px-6 text-sm font-semibold text-paper hover:bg-forest-hover lg:h-11"
            >
              Find gatherings
            </Button>
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Activity filters">
            {activities.map((label) => (
              <button
                key={label}
                type="button"
                onClick={() => setActivity(label)}
                aria-pressed={activity === label}
                className={cn(
                  "h-10 rounded-full border px-4 text-sm font-semibold transition",
                  activity === label
                    ? "border-forest bg-forest text-paper"
                    : "border-line bg-paper text-ink hover:border-forest/40",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {error ? (
        <section className="px-5 pb-16 lg:px-28">
          <div className="mx-auto w-full max-w-[1216px] rounded-[20px] border border-line bg-paper p-10 text-center" role="alert">
            <h2 className="font-display text-3xl text-ink">We couldn&apos;t load gatherings.</h2>
            <p className="mt-2 text-muted-text">{error}</p>
            <Button onClick={() => setReloadKey((key) => key + 1)} className="mt-6 rounded-full bg-forest text-paper hover:bg-forest-hover">
              Try again
            </Button>
          </div>
        </section>
      ) : loading ? (
        <section className="px-5 pb-16 lg:px-28" aria-label="Loading gatherings">
          <div className="mx-auto grid w-full max-w-[1216px] gap-6 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="overflow-hidden rounded-[20px] border border-line bg-paper">
                <Skeleton className="h-44 w-full rounded-none" />
                <div className="flex flex-col gap-2 p-5">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-7 w-48" />
                  <Skeleton className="h-4 w-40" />
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : visible.length === 0 ? (
        <section className="px-5 pb-16 lg:px-28">
          <div className="mx-auto w-full max-w-[1216px] rounded-[20px] border border-line bg-paper p-10 text-center">
            <h2 className="font-display text-3xl text-ink">Nothing here yet.</h2>
            <p className="mt-2 text-muted-text">
              No gatherings match those filters. Try another city or activity — or start one yourself.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button
                type="button"
                variant="outline"
                className="rounded-full border-line bg-paper text-forest"
                onClick={() => {
                  setSearch("");
                  setCity("");
                  setAppliedCity("");
                  setActivity("All activities");
                  setWhen("any");
                }}
              >
                Clear filters
              </Button>
              <Button className="rounded-full bg-forest text-paper hover:bg-forest-hover" render={<Link href="/create" />}>
Host a gathering
</Button>
            </div>
          </div>
        </section>
      ) : (
        <>
          {featured && (
            <section className="px-5 pb-10 lg:px-28">
              <div className="mx-auto flex w-full max-w-[1216px] flex-col overflow-hidden rounded-[24px] bg-forest lg:flex-row">
                <div className="flex flex-col items-start gap-4 px-8 py-8 text-paper lg:w-[502px] lg:shrink-0 lg:px-10 lg:py-8">
                  <p className="flex items-center gap-2 text-xs font-bold tracking-[0.96px] uppercase">
                    <HugeiconsIcon icon={SparklesIcon} size={16} />
                    This week&apos;s pick
                  </p>
                  <h2 className="font-display text-4xl leading-[44px] tracking-[-0.5px]">{featured.title}</h2>
                  <p className="line-clamp-3 text-[15px] leading-[23px] text-paper/85">{featured.description}</p>
                  <p className="text-xs font-bold tracking-[0.96px] uppercase">
                    {formatDateLabel(featured.startTime)} / {featured.venueName}, {featured.city}
                  </p>
                  <Button
                    render={<Link href={`/gatherings/${featured.gatheringId}`} />}
                    className="mt-1 h-11 rounded-full bg-paper px-5 text-sm font-semibold text-forest hover:bg-paper/90"
                  >
                    View gathering
                    <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
                  </Button>
                </div>
                <div className="relative min-h-[220px] flex-1">
                  <Image
                    src={imageForActivity(featured.activityType, featured.title)}
                    alt=""
                    fill
                    sizes="(max-width: 1024px) 100vw, 714px"
                    className="object-cover"
                  />
                </div>
              </div>
            </section>
          )}

          <section className="px-5 pb-16 lg:px-28">
            <div className="mx-auto flex w-full max-w-[1216px] flex-col gap-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <p className="text-xs font-bold tracking-[0.96px] text-terracotta uppercase">Make a little plan</p>
                  <h2 className="font-display text-4xl leading-[43px] text-ink">Upcoming {placeLabel}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActivity("Coffee")}
                  className="flex items-center gap-1.5 text-sm font-semibold text-forest"
                >
                  See coffee gatherings
                  <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
                </button>
              </div>
              {rest.length > 0 ? (
                <div className="grid gap-6 md:grid-cols-3">
                  {rest.slice(0, 6).map((gathering) => (
                    <GatheringCard key={gathering.gatheringId} gathering={gathering} />
                  ))}
                </div>
              ) : (
                <p className="text-muted-text">More gatherings will appear here as neighbors plan them.</p>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
