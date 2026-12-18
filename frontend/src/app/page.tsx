"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight01Icon,
  Chat01Icon,
  HeartIcon,
  Search01Icon,
  ShieldUserIcon,
  SparklesIcon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { listGatherings } from "@/lib/api";
import { formatDateLabel, imageForActivity } from "@/lib/format";
import { Gathering } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { GatheringCard } from "@/components/gathering-card";
import { Skeleton } from "@/components/ui/skeleton";

const whyItems = [
  {
    icon: HeartIcon,
    title: "Belonging",
    body: "Small groups, first names, and hosts who remember yours. New to London or not, you will be expected — in the best way.",
  },
  {
    icon: Chat01Icon,
    title: "Friendship",
    body: "Conversation comes easier side by side: over coffee, a walk or a board game, there's always something to talk about.",
  },
  {
    icon: SparklesIcon,
    title: "Human connection",
    body: "No feeds, no followers, no performance. Just a few people, a public place, and an hour or two of real company.",
  },
];

const howSteps = [
  { number: "1", title: "Discover", body: "Find a small gathering near you that fits your week." },
  { number: "2", title: "Request to join", body: "Ask for a place — it only takes a moment." },
  { number: "3", title: "Host approves", body: "Your host reviews requests and confirms who's coming." },
  { number: "4", title: "Meet", body: "Show up as you are, in a public place, and enjoy the company." },
];

function spotsLeft(gathering: Gathering): string {
  const left = Math.max(gathering.capacity - gathering.confirmedCount, 0);
  if (left === 0) return "Gathering full";
  return `${left} spot${left === 1 ? "" : "s"} left`;
}

export default function LandingPage() {
  const [examples, setExamples] = useState<Gathering[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    listGatherings({ limit: 8, city: "London" })
      .then((result) => {
        if (!cancelled) setExamples(result.gatherings);
      })
      .catch(() => {
        if (!cancelled) setExamples([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const previews = examples.slice(0, 3);

  return (
    <div className="bg-canvas">
      <section className="mx-auto grid w-full max-w-[1280px] items-center gap-10 px-5 pt-14 pb-16 lg:grid-cols-2 lg:px-10 lg:pt-20 lg:pb-24">
        <div>
          <h1 className="font-display text-[52px] leading-[1.05] font-black tracking-tight text-ink sm:text-6xl lg:text-[72px]">
            Find your people.
            <br />
            Feel at home.
          </h1>
          <p className="mt-6 max-w-[480px] text-lg leading-[1.6] text-muted-text">
            Join welcoming, small in-person gatherings in London. Make real friends and feel less lonely, one meetup at a time.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button render={<Link href="/discover" />} className="h-[52px] rounded-full bg-forest px-8 text-base font-semibold text-white transition hover:-translate-y-px hover:bg-forest-hover">
              Discover Gatherings
            </Button>
            <Button render={<Link href="/create" />} variant="outline" className="h-[52px] rounded-full border-terracotta bg-canvas px-8 text-base font-semibold text-terracotta transition hover:-translate-y-px hover:bg-canvas">
              Host an Event
            </Button>
          </div>
        </div>

        <div className="relative mx-auto h-[420px] w-full max-w-[560px] sm:h-[480px] lg:h-[540px]" aria-hidden="true">
          <div className="absolute top-[6%] left-0 w-[46%] rotate-[-3deg] rounded-xl bg-white p-2 shadow-[0_16px_40px_rgba(28,21,16,0.18)]">
            <Image src="/images/alex.png" alt="" width={400} height={520} className="aspect-[3/4] w-full rounded-lg object-cover" />
          </div>
          <div className="absolute top-0 right-0 w-[54%] rotate-[2deg] rounded-xl bg-white p-2 shadow-[0_16px_40px_rgba(28,21,16,0.18)]">
            <Image src="/images/seed/dinner.jpg" alt="" width={460} height={340} className="aspect-[4/3] w-full rounded-lg object-cover" />
          </div>
          <div className="absolute right-[4%] bottom-0 w-[58%] rotate-[-2deg] rounded-xl bg-white p-2 shadow-[0_16px_40px_rgba(28,21,16,0.18)]">
            <Image src="/images/landing.png" alt="" width={480} height={330} className="aspect-[3/2] w-full rounded-lg object-cover" />
          </div>
        </div>
      </section>

      <section aria-label="Upcoming gatherings ticker" className="border-y border-line bg-white py-5">
        {loading ? (
          <div className="mx-auto flex w-full max-w-[1280px] gap-4 overflow-hidden px-5 lg:px-10" aria-label="Loading gatherings">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-[60px] w-[320px] shrink-0 rounded-full" />
            ))}
          </div>
        ) : examples.length > 0 ? (
          <div className="flex gap-4 overflow-x-auto px-5 pb-1 lg:px-10">
            {examples.map((gathering) => (
              <Link
                key={gathering.gatheringId}
                href={`/gatherings/${gathering.gatheringId}`}
                className="flex shrink-0 items-center gap-3 rounded-full border border-line bg-mist py-1.5 pr-5 pl-1.5 transition hover:-translate-y-px hover:shadow-[0_8px_20px_rgba(28,21,16,0.10)]"
              >
                <span className="relative size-11 shrink-0 overflow-hidden rounded-full">
                  <Image src={imageForActivity(gathering.activityType, gathering.title)} alt="" fill sizes="44px" className="object-cover" />
                </span>
                <span>
                  <span className="block max-w-[220px] truncate text-[15px] font-semibold text-ink">{gathering.title}</span>
                  <span className="block text-[13px] text-muted-text">
                    {formatDateLabel(gathering.startTime)} · <span className="font-semibold text-terracotta">{spotsLeft(gathering)}</span>
                  </span>
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="px-5 text-center text-sm text-muted-text lg:px-10">
            New gatherings are being planned — <Link href="/sign-up" className="font-semibold text-terracotta">be the first to host one</Link>.
          </p>
        )}
      </section>

      <section className="mx-auto w-full max-w-[1280px] px-5 py-16 lg:px-10 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-[0.14em] text-terracotta uppercase">Gathering previews</p>
            <h2 className="mt-2 font-display text-4xl font-bold text-ink lg:text-5xl">Upcoming in London</h2>
          </div>
          <Link href="/discover" className="flex items-center gap-1.5 text-[15px] font-semibold text-terracotta">
            Explore all gatherings
            <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
          </Link>
        </div>
        {loading ? (
          <div className="mt-10 grid gap-6 md:grid-cols-3" aria-label="Loading gatherings">
            {[0, 1, 2].map((i) => (
              <div key={i} className="overflow-hidden rounded-xl border border-line bg-white">
                <Skeleton className="h-44 w-full rounded-none" />
                <div className="flex flex-col gap-2 p-5">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-7 w-48" />
                  <Skeleton className="h-4 w-40" />
                </div>
              </div>
            ))}
          </div>
        ) : previews.length > 0 ? (
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {previews.map((gathering) => (
              <GatheringCard key={gathering.gatheringId} gathering={gathering} />
            ))}
          </div>
        ) : (
          <div className="mt-10 rounded-xl border border-line bg-white p-10 text-center">
            <p className="font-display text-2xl font-bold text-ink">New gatherings are being planned.</p>
            <p className="mt-2 text-muted-text">Be the first to host something small and welcoming near you.</p>
          </div>
        )}
      </section>

      <section className="border-y border-line bg-white">
        <div className="mx-auto w-full max-w-[1280px] px-5 py-16 lg:px-10 lg:py-24">
          <p className="text-xs font-bold tracking-[0.14em] text-terracotta uppercase">Why Holiday Hangout</p>
          <h2 className="mt-2 max-w-[640px] font-display text-4xl leading-[1.1] font-bold text-ink lg:text-5xl">
            Good company is closer than you think.
          </h2>
          <div className="mt-12 grid gap-10 md:grid-cols-3">
            {whyItems.map((item) => (
              <article key={item.title}>
                <span className="flex size-12 items-center justify-center rounded-full bg-blush text-terracotta">
                  <HugeiconsIcon icon={item.icon} size={24} />
                </span>
                <h3 className="mt-5 font-display text-2xl font-bold text-ink">{item.title}</h3>
                <p className="mt-3 leading-[1.6] text-muted-text">{item.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="mx-auto w-full max-w-[1280px] scroll-mt-20 px-5 py-16 lg:px-10 lg:py-24">
        <p className="text-xs font-bold tracking-[0.14em] text-terracotta uppercase">How it works</p>
        <h2 className="mt-2 font-display text-4xl font-bold text-ink lg:text-5xl">From screen to table</h2>
        <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {howSteps.map((step, index) => (
            <li key={step.number} className="relative">
              <span className="flex size-11 items-center justify-center rounded-full bg-forest font-display text-lg font-bold text-white">
                {step.number}
              </span>
              {index < howSteps.length - 1 && (
                <span aria-hidden="true" className="absolute top-5 left-14 hidden h-px w-[calc(100%-56px)] bg-line lg:block" />
              )}
              <h3 className="mt-5 font-display text-[22px] font-bold text-ink">{step.title}</h3>
              <p className="mt-2 leading-[1.6] text-muted-text">{step.body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-10 flex flex-wrap items-center gap-2 text-sm text-muted-text">
          <HugeiconsIcon icon={ShieldUserIcon} size={18} className="text-terracotta" />
          Gatherings meet in public places, and hosts approve every request — so you always know who&apos;s coming.
        </p>
      </section>

      <section className="bg-forest px-5 py-16 text-center lg:py-24">
        <h2 className="mx-auto max-w-[720px] font-display text-4xl leading-[1.1] font-bold text-white lg:text-5xl">
          Host something small. Make someone&apos;s week.
        </h2>
        <p className="mx-auto mt-4 max-w-[520px] leading-[1.6] text-white/85">
          A coffee, a walk, a table for six — the best plans start with one person saying “join me”.
        </p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <Button render={<Link href="/create" />} className="h-[52px] rounded-full bg-white px-8 text-base font-semibold text-terracotta transition hover:-translate-y-px hover:bg-white/90">
            Host an Event
          </Button>
          <Button render={<Link href="/discover" />} variant="outline" className="h-[52px] rounded-full border-white/70 bg-transparent px-8 text-base font-semibold text-white transition hover:-translate-y-px hover:bg-transparent">
            Discover Gatherings
          </Button>
        </div>
        <p className="mt-8 flex items-center justify-center gap-2 text-sm text-white/70">
          <HugeiconsIcon icon={Search01Icon} size={16} />
          <HugeiconsIcon icon={UserGroupIcon} size={16} />
          Small groups · Public places · Host approved
        </p>
      </section>
    </div>
  );
}
