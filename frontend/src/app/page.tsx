"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight01Icon,
  HeartIcon,
  Location01Icon,
  Tick01Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { listGatherings } from "@/lib/api";
import { GatheringImage } from "@/components/gathering-image";
import { formatDateLabel } from "@/lib/format";
import { Gathering } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { GatheringCard } from "@/components/gathering-card";
import { Skeleton } from "@/components/ui/skeleton";

const whyItems = [
  {
    icon: UserGroupIcon,
    iconClass: "bg-butter text-terracotta",
    title: "Belonging",
    body: "Find a welcoming space where you can be yourself. Our gatherings are intentionally small to foster real conversation and a sense of community.",
  },
  {
    icon: HeartIcon,
    iconClass: "bg-blush text-terracotta",
    title: "Friendship",
    body: "Build lasting relationships. Whether you're new to the city or just looking to expand your circle, you'll meet people who want to connect.",
  },
  {
    icon: Location01Icon,
    iconClass: "bg-sage text-forest",
    title: "Human Connection",
    body: "Meet in person. Step away from the screen and share a meal, a walk or a game with people near you.",
  },
];

const howSteps = [
  { number: "1", title: "Discover", body: "Browse curated, small-group gatherings happening in your city." },
  { number: "2", title: "Request to join", body: "Send a quick request to the host to ensure a good fit." },
  { number: "3", title: "Host approves", body: "Once approved, you'll receive all the details you need." },
  { number: "4", title: "Meet in person", body: "Show up, share a meal or activity, and make real friends." },
];

const hostChecklist = [
  "Full control over guest list and capacity",
  "Safe, moderated community",
  "Build your host trust score",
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

  const previews = examples.slice(0, 4);

  return (
    <div className="bg-canvas">
      <section className="mx-auto grid w-full max-w-[1280px] items-center gap-16 px-5 pt-14 pb-16 lg:grid-cols-2 lg:px-10 lg:pt-32 lg:pb-20">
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
            <Button render={<Link href="/discover" />} className="h-[52px] rounded-full bg-forest px-8 text-base font-semibold text-white shadow-[0_10px_24px_rgba(196,82,42,0.35)] transition hover:-translate-y-px hover:bg-forest-hover">
              Discover Gatherings
            </Button>
            <Button render={<Link href="/create" />} variant="outline" className="h-[52px] rounded-full border-terracotta bg-canvas px-8 text-base font-semibold text-terracotta transition hover:-translate-y-px hover:bg-canvas">
              Host an Event
            </Button>
          </div>
        </div>

        <div className="relative mx-auto h-[420px] w-full max-w-[560px] sm:h-[480px] lg:h-[600px]" aria-hidden="true">
          <div className="absolute top-[10%] left-0 z-10 w-[55%] rotate-[-3deg] rounded-2xl border-4 border-white bg-white shadow-[0_16px_40px_rgba(28,21,16,0.18)] transition-transform duration-500 hover:rotate-0">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl">
              <Image src="/images/approved/approved-sketch-regents-park.jpg" alt="" fill sizes="300px" className="object-cover" />
            </div>
          </div>
          <div className="absolute top-0 right-[5%] z-20 w-[50%] rotate-[2deg] rounded-2xl border-4 border-white bg-white shadow-[0_16px_40px_rgba(28,21,16,0.18)] transition-transform duration-500 hover:rotate-0">
            <div className="relative aspect-square w-full overflow-hidden rounded-xl">
              <Image src="/images/approved/approved-dinner-vauxhall.jpg" alt="" fill sizes="280px" className="object-cover" />
            </div>
          </div>
          <div className="absolute right-[15%] bottom-[5%] z-30 w-[60%] rotate-[-2deg] rounded-2xl border-4 border-white bg-white shadow-[0_16px_40px_rgba(28,21,16,0.18)] transition-transform duration-500 hover:rotate-0">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl">
              <Image src="/images/approved/approved-walk-hyde-park.jpg" alt="" fill sizes="340px" className="object-cover" />
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Upcoming gatherings ticker" className="border-y border-line bg-white py-6">
        {loading ? (
          <div className="mx-auto flex w-full max-w-[1280px] gap-4 overflow-hidden px-5 lg:px-10" aria-label="Loading gatherings">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-[60px] w-[320px] shrink-0 rounded-full" />
            ))}
          </div>
        ) : examples.length > 0 ? (
          <div className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="flex w-max px-5 lg:px-10">
              {examples.map((gathering) => (
                <Link
                  key={gathering.gatheringId}
                  href={`/gatherings/${gathering.gatheringId}`}
                  className="mr-4 flex shrink-0 items-center gap-3 rounded-full border border-line bg-mist py-2 pr-6 pl-2 transition hover:-translate-y-px hover:shadow-[0_8px_20px_rgba(28,21,16,0.10)]"
                >
                  <span className="relative size-12 shrink-0 overflow-hidden rounded-full">
                    <GatheringImage gathering={gathering} iconSize={20} sizes="48px" />
                  </span>
                  <span>
                    <span className="block max-w-[220px] truncate text-sm font-semibold text-ink">{gathering.title}</span>
                    <span className="block text-xs text-muted-text">
                      {formatDateLabel(gathering.startTime)} · <span className="font-semibold text-terracotta">{spotsLeft(gathering)}</span>
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        ) : (
          <p className="px-5 text-center text-sm text-muted-text lg:px-10">
            New gatherings are being planned — <Link href="/sign-up" className="font-semibold text-terracotta">be the first to host one</Link>.
          </p>
        )}
      </section>

      <section className="bg-canvas">
        <div className="mx-auto w-full max-w-[1280px] px-5 py-20 text-center lg:px-10 lg:py-32">
          <h2 className="font-display text-4xl font-bold text-ink lg:text-5xl">Why Holiday Hangout?</h2>
          <p className="mx-auto mt-4 max-w-[640px] leading-[1.6] text-muted-text">
            We believe that real human connection is the antidote to loneliness. Our platform is designed to bring people together in intimate, authentic settings.
          </p>
          <div className="mt-14 grid gap-10 md:grid-cols-3">
            {whyItems.map((item) => (
              <article key={item.title} className="flex flex-col items-center">
                <span className={`flex size-14 items-center justify-center rounded-2xl ${item.iconClass}`}>
                  <HugeiconsIcon icon={item.icon} size={26} />
                </span>
                <h3 className="mt-5 font-display text-2xl font-bold text-ink">{item.title}</h3>
                <p className="mt-3 max-w-[300px] leading-[1.6] text-muted-text">{item.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-20 bg-mist">
        <div className="mx-auto w-full max-w-[1280px] px-5 py-20 lg:px-10 lg:py-32">
          <h2 className="font-display text-4xl font-bold text-ink lg:text-5xl">How it works</h2>
          <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {howSteps.map((step) => (
              <li key={step.number} className="rounded-2xl border border-line bg-white p-8">
                <span className="flex size-14 items-center justify-center rounded-full bg-forest font-display text-xl font-bold text-white">
                  {step.number}
                </span>
                <h3 className="mt-6 font-display text-[22px] font-bold text-ink">{step.title}</h3>
                <p className="mt-2 leading-[1.6] text-muted-text">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-canvas">
        <div className="mx-auto w-full max-w-[1280px] px-5 py-20 lg:px-10 lg:py-32">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-4xl font-bold text-ink lg:text-5xl">Live in London</h2>
              <p className="mt-3 max-w-[560px] leading-[1.6] text-muted-text">
                Discover upcoming gatherings hosted by locals. From dinner parties to park walks, find your next great afternoon.
              </p>
            </div>
            <Button render={<Link href="/discover" />} variant="outline" className="h-11 rounded-full border-terracotta bg-transparent px-6 text-sm font-semibold text-terracotta hover:bg-transparent">
              View all gatherings
              <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
            </Button>
          </div>
          {loading ? (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4" aria-label="Loading gatherings">
              {[0, 1, 2, 3].map((i) => (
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
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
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
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto grid w-full max-w-[1280px] items-center gap-12 px-5 py-20 lg:grid-cols-2 lg:px-10 lg:py-32">
          <div className="relative mx-auto w-full max-w-[460px] rotate-[-1deg] rounded-[2rem] border-8 border-mist bg-white shadow-[0_16px_40px_rgba(28,21,16,0.14)]">
            <div className="flex aspect-[4/5] w-full items-center justify-center rounded-[1.6rem] bg-sage" aria-hidden="true">
              <Image src="/images/brand.svg" alt="" width={112} height={112} />
            </div>
          </div>
          <div>
            <h2 className="font-display text-4xl leading-[1.1] font-bold text-ink lg:text-5xl">Open your doors. Grow your community.</h2>
            <p className="mt-4 max-w-[520px] leading-[1.6] text-muted-text">
              Hosting a gathering is the easiest way to meet people who share your interests. Whether it&apos;s a home-cooked dinner, a local pub quiz, or a Sunday walk, you set the tone and choose who joins.
            </p>
            <ul className="mt-7 flex flex-col gap-3.5">
              {hostChecklist.map((item) => (
                <li key={item} className="flex items-center gap-3 text-[15px] font-medium text-ink">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-sage text-forest">
                    <HugeiconsIcon icon={Tick01Icon} size={16} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <Button render={<Link href="/create" />} className="mt-9 h-[52px] rounded-full bg-forest px-8 text-base font-semibold text-white shadow-[0_10px_24px_rgba(196,82,42,0.35)] transition hover:-translate-y-px hover:bg-forest-hover">
              Become a Host
            </Button>
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-forest px-5 py-24 text-center lg:py-32">
        <span aria-hidden="true" className="pointer-events-none absolute -top-24 -left-24 size-72 rounded-full border-[24px] border-white/10" />
        <span aria-hidden="true" className="pointer-events-none absolute -right-20 -bottom-28 size-80 rounded-full border-[24px] border-white/10" />
        <h2 className="relative mx-auto max-w-[720px] font-display text-4xl leading-[1.1] font-bold text-white lg:text-6xl">
          Ready to find your people?
        </h2>
        <p className="relative mx-auto mt-4 max-w-[560px] leading-[1.6] text-white/90">
          Join thousands of others in London who are making genuine connections every day.
        </p>
        <Button render={<Link href="/sign-up" />} className="relative mt-9 h-[52px] rounded-full bg-canvas px-8 text-base font-semibold text-terracotta transition hover:-translate-y-px hover:bg-canvas">
          Join for free
        </Button>
      </section>
    </div>
  );
}
