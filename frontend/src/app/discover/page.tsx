"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowRight01Icon,
  Calendar01Icon,
  ListViewIcon,
  Location01Icon,
  MapPinpoint01Icon,
  Search01Icon,
  SlidersHorizontalIcon,
  SparklesIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { ApiError, listGatherings } from "@/lib/api";
import { GatheringImage } from "@/components/gathering-image";
import { formatDateLabel } from "@/lib/format";
import { Gathering } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { GatheringCard } from "@/components/gathering-card";

const GatheringMap = dynamic(
  () => import("@/components/gathering-map").then((mod) => mod.GatheringMap),
  { ssr: false },
);

const categories = [
  { label: "All", value: undefined as string | undefined },
  { label: "Dining", value: "Food & drink" },
  { label: "Outdoors", value: "Outdoors" },
  { label: "Culture", value: "Arts & culture" },
  { label: "Games", value: "Games" },
  { label: "Nightlife", value: "Nightlife" },
];

export default function DiscoverPage() {
  const [city, setCity] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<(typeof categories)[number]>(categories[0]);
  const [dateFrom, setDateFrom] = useState("");
  const [spotsOnly, setSpotsOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [distanceMiles] = useState(10);
  const [gatherings, setGatherings] = useState<Gathering[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const result = await listGatherings({
          city: city.trim() || undefined,
          activityType: category.value,
          from: dateFrom ? new Date(`${dateFrom}T00:00:00`).toISOString() : undefined,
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
  }, [city, category, dateFrom, reloadKey]);

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return gatherings.filter((g) => {
      if (spotsOnly && g.confirmedCount >= g.capacity) return false;
      if (!needle) return true;
      return [g.title, g.venueName, g.city, g.activityType].some((field) => field.toLowerCase().includes(needle));
    });
  }, [gatherings, search, spotsOnly]);

  const selectedGathering = visible.find((g) => g.gatheringId === selectedId) ?? null;
  const featured = visible[0];
  const rest = visible.slice(1);
  const hasActiveFilters = Boolean(city.trim() || category.value || dateFrom || spotsOnly || search.trim());

  function clearFilters() {
    setCity("");
    setSearch("");
    setCategory(categories[0]);
    setDateFrom("");
    setSpotsOnly(false);
  }

  const filterPanel = (
    <div className="flex flex-col gap-6">
      <section aria-label="Search">
        <label className="flex h-11 items-center gap-2.5 rounded-lg border border-line bg-white px-3.5 focus-within:border-terracotta">
          <HugeiconsIcon icon={Search01Icon} size={18} className="shrink-0 text-muted-text" />
          <input
            aria-label="Search gatherings"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search gatherings"
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-text"
          />
        </label>
      </section>

      <section aria-label="Categories">
        <h2 className="text-xs font-bold tracking-[0.14em] text-ink uppercase">Categories</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {categories.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => setCategory(item)}
              aria-pressed={category.label === item.label}
              className={cn(
                "h-9 rounded-full border px-3.5 text-[13px] font-medium transition",
                category.label === item.label
                  ? "border-transparent bg-amber-brand text-ink"
                  : "border-line bg-white text-ink hover:border-terracotta/50",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      <hr className="border-line" />

      <section aria-label="When">
        <h2 className="text-sm font-semibold text-ink">When</h2>
        <label className="mt-3 flex h-11 items-center gap-2.5 rounded-lg border border-line bg-white px-3.5 focus-within:border-terracotta">
          <HugeiconsIcon icon={Calendar01Icon} size={18} className="shrink-0 text-muted-text" />
          <input
            aria-label="From date"
            type="date"
            value={dateFrom}
            onChange={(event) => setDateFrom(event.target.value)}
            className="w-full bg-transparent text-sm outline-none"
          />
        </label>
      </section>

      <hr className="border-line" />

      <section aria-label="Distance">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold tracking-[0.14em] text-ink uppercase">Distance</h2>
          <span className="text-xs text-muted-text">{distanceMiles} mi</span>
        </div>
        <input
          type="range"
          min={1}
          max={50}
          value={distanceMiles}
          disabled
          aria-label="Distance in miles (available with map view)"
          title="Distance filtering arrives with map view"
          className="mt-3 w-full accent-terracotta disabled:opacity-60"
        />
        <div className="flex justify-between text-[11px] text-muted-text">
          <span>1 mi</span>
          <span>50 mi</span>
        </div>
      </section>

      <hr className="border-line" />

      <section aria-label="City">
        <h2 className="text-sm font-semibold text-ink">City</h2>
        <label className="mt-3 flex h-11 items-center gap-2.5 rounded-lg border border-line bg-white px-3.5 focus-within:border-terracotta">
          <HugeiconsIcon icon={Location01Icon} size={18} className="shrink-0 text-muted-text" />
          <input
            aria-label="City filter"
            value={city}
            onChange={(event) => setCity(event.target.value)}
            placeholder="London"
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-text"
          />
        </label>
      </section>

      <hr className="border-line" />

      <section aria-label="Spots available only" className="flex items-center justify-between gap-4">
        <span>
          <span className="block text-sm font-semibold text-ink">Spots available only</span>
          <span className="block text-xs text-muted-text">Hide full gatherings</span>
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={spotsOnly}
          aria-label="Spots available only"
          onClick={() => setSpotsOnly((value) => !value)}
          className={cn(
            "relative h-6 w-11 shrink-0 rounded-full transition-colors",
            spotsOnly ? "bg-forest" : "bg-mist",
          )}
        >
          <span
            className={cn(
              "absolute top-0.5 size-5 rounded-full bg-white shadow transition-all",
              spotsOnly ? "left-[22px]" : "left-0.5",
            )}
          />
        </button>
      </section>
    </div>
  );

  return (
    <div className="bg-canvas">
      <section className="mx-auto w-full max-w-[1280px] px-5 pt-10 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl font-bold text-ink">Discover</h1>
            <p className="mt-1.5 text-muted-text">Find welcoming gatherings near you.</p>
          </div>
          <button
            type="button"
            onClick={() => setViewMode((mode) => (mode === "list" ? "map" : "list"))}
            aria-pressed={viewMode === "map"}
            className="flex h-11 items-center gap-2 rounded-full border border-line bg-white px-5 text-sm font-semibold text-ink shadow-[0_2px_8px_rgba(28,21,16,0.06)] transition hover:border-terracotta/50"
          >
            <HugeiconsIcon icon={viewMode === "list" ? MapPinpoint01Icon : ListViewIcon} size={18} />
            {viewMode === "list" ? "Map View" : "List View"}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowFilters((value) => !value)}
          aria-expanded={showFilters}
          className="mt-5 flex h-11 items-center gap-2 rounded-full border border-line bg-white px-5 text-sm font-semibold text-ink lg:hidden"
        >
          <HugeiconsIcon icon={SlidersHorizontalIcon} size={18} />
          {showFilters ? "Hide Filters" : "Show Filters"}
          {hasActiveFilters && <span className="size-2 rounded-full bg-terracotta" aria-label="Filters active" />}
        </button>
      </section>

      <div className="mx-auto grid w-full max-w-[1280px] items-start gap-8 px-5 pb-16 lg:grid-cols-[256px_1fr] lg:px-10">
        <aside
          aria-label="Filters"
          className={cn(
            "sticky top-24 mt-6 rounded-2xl border border-line bg-white p-5 shadow-[0_2px_12px_rgba(28,21,16,0.06)] lg:block",
            showFilters ? "block" : "hidden",
          )}
        >
          {filterPanel}
        </aside>

        <div className="min-w-0">
          {error ? (
            <div className="mt-6 rounded-xl border border-line bg-white p-10 text-center" role="alert">
              <h2 className="font-display text-3xl font-bold text-ink">We couldn&apos;t load gatherings.</h2>
              <p className="mt-2 text-muted-text">{error}</p>
              <Button onClick={() => setReloadKey((key) => key + 1)} className="mt-6 rounded-full bg-forest text-white hover:bg-forest-hover">
                Try again
              </Button>
            </div>
          ) : loading ? (
            <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3" aria-label="Loading gatherings">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="overflow-hidden rounded-xl border border-line bg-white">
                  <Skeleton className="aspect-[4/3] w-full rounded-none" />
                  <div className="flex flex-col gap-2 p-5">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-7 w-48" />
                    <Skeleton className="h-4 w-40" />
                  </div>
                </div>
              ))}
            </div>
          ) : visible.length === 0 ? (
            <div className="mt-6 rounded-xl border border-line bg-white p-10 text-center">
              <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-mist text-muted-text">
                <HugeiconsIcon icon={Location01Icon} size={28} />
              </span>
              <h2 className="mt-5 font-display text-3xl font-bold text-ink">No gatherings found</h2>
              <p className="mx-auto mt-2 max-w-[420px] text-muted-text">
                We couldn&apos;t find any gatherings matching your filters. Try expanding your search or selecting a different category.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Button type="button" onClick={clearFilters} className="rounded-full bg-forest text-white hover:bg-forest-hover">
                  Clear All Filters
                </Button>
                <Button render={<Link href="/create" />} variant="outline" className="rounded-full border-line bg-white text-terracotta">
                  Host a gathering
                </Button>
              </div>
            </div>
          ) : viewMode === "map" ? (
            <div className="mt-6">
              <GatheringMap gatherings={visible} selectedId={selectedId} onSelect={setSelectedId} />
              {selectedGathering && (
                <div
                  data-testid="selected-gathering-preview"
                  className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-terracotta bg-white p-5 shadow-[0_2px_12px_rgba(28,21,16,0.08)]"
                >
                  <div className="min-w-0">
                    <h2 className="font-display text-2xl font-bold text-ink">{selectedGathering.title}</h2>
                    <p className="mt-1 text-sm text-muted-text">
                      {formatDateLabel(selectedGathering.startTime)} · {selectedGathering.venueName},{" "}
                      {selectedGathering.city}
                    </p>
                    <p className="text-sm text-muted-text">
                      {Math.max(selectedGathering.capacity - selectedGathering.confirmedCount, 0)} spots left
                    </p>
                  </div>
                  <Button
                    render={<Link href={`/gatherings/${selectedGathering.gatheringId}`} />}
                    className="h-11 rounded-full bg-forest px-5 text-sm font-semibold text-white hover:bg-forest-hover"
                  >
                    View gathering
                    <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
                  </Button>
                </div>
              )}
              <h2 className="mt-10 font-display text-3xl font-bold text-ink">Gatherings on the map</h2>
              <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {visible.map((gathering) => (
                  <GatheringCard
                    key={gathering.gatheringId}
                    gathering={gathering}
                    selected={gathering.gatheringId === selectedId}
                    onSelect={setSelectedId}
                  />
                ))}
              </div>
            </div>
          ) : (
            <>
              {featured && (
                <div className="mt-6 flex flex-col overflow-hidden rounded-2xl bg-forest lg:flex-row">
                  <div className="flex flex-col items-start gap-4 px-8 py-8 text-white lg:w-[440px] lg:shrink-0">
                    <p className="flex items-center gap-2 text-xs font-bold tracking-[0.14em] uppercase">
                      <HugeiconsIcon icon={SparklesIcon} size={16} />
                      This week&apos;s pick
                    </p>
                    <h2 className="font-display text-4xl leading-[1.1] font-bold">{featured.title}</h2>
                    <p className="line-clamp-3 text-[15px] leading-[23px] text-white/85">{featured.description}</p>
                    <p className="text-xs font-bold tracking-[0.14em] uppercase">
                      {formatDateLabel(featured.startTime)} / {featured.venueName}, {featured.city}
                    </p>
                    <Button render={<Link href={`/gatherings/${featured.gatheringId}`} />} className="mt-1 h-11 rounded-full bg-white px-5 text-sm font-semibold text-terracotta hover:bg-white/90">
                      View gathering
                      <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
                    </Button>
                  </div>
                  <div className="relative min-h-[220px] flex-1">
                    <GatheringImage
                      gathering={featured}
                      sizes="(max-width: 1024px) 100vw, 714px"
                      iconSize={72}
                    />
                  </div>
                </div>
              )}

              <div className="mt-10 flex flex-wrap items-end justify-between gap-3">
                <h2 className="font-display text-3xl font-bold text-ink">
                  Upcoming{city.trim() ? ` in ${city.trim()}` : " near you"}
                </h2>
                <button
                  type="button"
                  onClick={() => setCategory(categories.find((c) => c.label === "Dining") ?? categories[0])}
                  className="flex items-center gap-1.5 text-sm font-semibold text-terracotta"
                >
                  See dining gatherings
                  <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
                </button>
              </div>
              {rest.length > 0 ? (
                <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                  {rest.slice(0, 9).map((gathering) => (
                    <GatheringCard key={gathering.gatheringId} gathering={gathering} />
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-muted-text">More gatherings will appear here as neighbors plan them.</p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
