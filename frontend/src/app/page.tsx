"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight01Icon,
  CheckmarkSquare01Icon,
  Search01Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { listGatherings } from "@/lib/api";
import { Gathering } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { GatheringCard } from "@/components/gathering-card";
import { Skeleton } from "@/components/ui/skeleton";

const steps = [
  {
    number: "01",
    title: "Find your kind of plan",
    body: "Pick a nearby gathering that fits your interests and your week.",
    icon: Search01Icon,
    className: "bg-sage",
  },
  {
    number: "02",
    title: "Ask for a place",
    body: "Send a request. The host will let you know if there's room.",
    icon: CheckmarkSquare01Icon,
    className: "bg-butter",
  },
  {
    number: "03",
    title: "Show up as you are",
    body: "Meet in a public spot, get introduced, and see where the conversation goes.",
    icon: UserGroupIcon,
    className: "bg-blush",
  },
];

export default function LandingPage() {
  const [examples, setExamples] = useState<Gathering[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    listGatherings({ limit: 3 })
      .then((result) => {
        if (!cancelled) setExamples(result.gatherings.slice(0, 3));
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

  return (
    <div className="bg-canvas">
      <section className="px-5 py-10 lg:px-28 lg:py-[52px]">
        <div className="mx-auto flex w-full max-w-[1216px] flex-col overflow-hidden rounded-[32px] bg-blush lg:flex-row">
          <div className="flex flex-col items-start gap-[18px] px-6 py-10 sm:px-11 lg:w-[570px] lg:shrink-0 lg:py-12">
            <p className="text-xs font-bold tracking-[0.96px] text-terracotta uppercase">Small gatherings, near you</p>
            <h1 className="font-display text-5xl leading-[54px] tracking-[-1.5px] text-ink sm:text-6xl sm:leading-[64px] lg:text-[72px] lg:leading-[77px] lg:tracking-[-2.16px]">
              <span className="block lg:whitespace-nowrap">Good things</span>
              <span className="block lg:whitespace-nowrap">happen in</span>
              <span className="block lg:whitespace-nowrap">good company.</span>
            </h1>
            <p className="max-w-[402px] text-lg leading-[27px] text-ink">
              Share a meal, go for a walk, or linger over coffee with a few people nearby.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 py-2">
              <Button className="h-11 rounded-full bg-forest px-5 text-sm font-semibold text-paper hover:bg-forest-hover" render={<Link href="/sign-up" />}>

                  Sign up
                  <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
                
</Button>
              <Button variant="outline" className="h-11 rounded-full border-line bg-paper px-5 text-sm font-semibold text-forest hover:bg-paper" render={<Link href="/discover" />}>
Discover gatherings
</Button>
            </div>
          </div>
          <div className="relative min-h-[260px] flex-1 lg:min-h-0">
            <Image
              src="/images/landing.png"
              alt="Friends talking around a restaurant table"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 646px"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      <section className="bg-paper px-5 py-10 lg:px-28 lg:py-10">
        <div className="mx-auto flex w-full max-w-[1216px] flex-col gap-6">
          <div className="flex flex-col gap-1">
            <p className="text-xs font-bold tracking-[0.96px] text-terracotta uppercase">From the screen to the table</p>
            <h2 className="font-display text-4xl leading-[51px] tracking-[-1.44px] text-ink sm:text-5xl">
              A small plan is all it takes.
            </h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {steps.map((step) => (
              <article key={step.number} className={`flex flex-col gap-3 rounded-[20px] p-6 ${step.className}`}>
                <div className="flex items-center justify-between">
                  <HugeiconsIcon icon={step.icon} size={24} className="text-forest" />
                  <span className="text-xs font-bold tracking-[0.96px] text-forest">{step.number}</span>
                </div>
                <h3 className="font-display text-[28px] leading-[30px] tracking-[-0.28px] text-ink">{step.title}</h3>
                <p className="text-[15px] leading-[23px] text-muted-text">{step.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 py-10 lg:px-28 lg:py-10">
        <div className="mx-auto flex w-full max-w-[1216px] flex-col gap-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-col gap-1">
              <p className="text-xs font-bold tracking-[0.96px] text-terracotta uppercase">A taste of what&apos;s nearby</p>
              <h2 className="font-display text-4xl leading-[51px] tracking-[-1.44px] text-ink sm:text-5xl">
                Try something together.
              </h2>
            </div>
            <Link href="/discover" className="flex items-center gap-1.5 text-sm font-semibold text-forest">
              Explore London gatherings
              <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
            </Link>
          </div>
          {loading ? (
            <div className="grid gap-6 md:grid-cols-3" aria-label="Loading gatherings">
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
          ) : examples.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-3">
              {examples.map((gathering) => (
                <GatheringCard key={gathering.gatheringId} gathering={gathering} />
              ))}
            </div>
          ) : (
            <div className="rounded-[20px] border border-line bg-paper p-8 text-center">
              <p className="font-display text-2xl text-ink">New gatherings are being planned.</p>
              <p className="mt-2 text-muted-text">Be the first to host something small and welcoming near you.</p>
              <Button className="mt-5 rounded-full bg-forest text-paper hover:bg-forest-hover" render={<Link href="/sign-up" />}>
Sign up to host
</Button>
            </div>
          )}
        </div>
      </section>

      <section className="px-5 pb-12 lg:px-28">
        <div className="mx-auto flex w-full max-w-[1216px] flex-col items-start justify-between gap-6 rounded-[24px] bg-forest px-8 py-10 sm:flex-row sm:items-center lg:px-12">
          <div>
            <h2 className="font-display text-4xl leading-[51px] tracking-[-1.44px] text-paper">There&apos;s room for you here.</h2>
            <p className="mt-1 text-paper/80">Your next good conversation could be just around the corner.</p>
          </div>
          <Button className="h-11 shrink-0 rounded-full bg-paper px-5 text-sm font-semibold text-forest hover:bg-paper/90" render={<Link href="/sign-up" />}>

              Sign up
              <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
            
</Button>
        </div>
      </section>
    </div>
  );
}
