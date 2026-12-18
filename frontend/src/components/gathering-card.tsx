import Image from "next/image";
import Link from "next/link";
import { formatDateLabel, imageForActivity, placesLabel } from "@/lib/format";
import { Gathering } from "@/lib/types";
import { cn } from "@/lib/utils";

export function GatheringCard({ gathering, className }: { gathering: Gathering; className?: string }) {
  return (
    <Link
      href={`/gatherings/${gathering.gatheringId}`}
      className={cn(
        "group block overflow-hidden rounded-xl border border-line bg-white shadow-[0_2px_12px_rgba(28,21,16,0.08)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(28,21,16,0.12)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest",
        className,
      )}
    >
      <div className="relative h-44 overflow-hidden">
        <Image
          src={imageForActivity(gathering.activityType, gathering.title)}
          alt=""
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 390px"
          className="object-cover transition duration-300 group-hover:scale-[1.03]"
        />
      </div>
      <div className="flex flex-col gap-1.5 p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-bold tracking-[0.96px] text-terracotta uppercase">
            {formatDateLabel(gathering.startTime)}
          </p>
          <span className="rounded-full bg-blush px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-terracotta">
            {placesLabel(gathering.confirmedCount, gathering.capacity)}
          </span>
        </div>
        <h3 className="font-display text-[28px] leading-[30px] font-normal tracking-[-0.28px] text-ink">
          {gathering.title}
        </h3>
        <p className="text-sm text-muted-text">
          {gathering.venueName} · {gathering.city}
        </p>
        <p className="mt-1 text-sm text-muted-text">Hosted by a neighbor</p>
      </div>
    </Link>
  );
}
