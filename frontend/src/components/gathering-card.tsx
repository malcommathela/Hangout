import Link from "next/link";
import { UserGroupIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { GatheringImage } from "@/components/gathering-image";
import { categoryDisplayLabel, formatCardDate, placesLabel } from "@/lib/format";
import { Gathering } from "@/lib/types";
import { cn } from "@/lib/utils";

export function GatheringCard({
  gathering,
  className,
  selected,
  onSelect,
}: {
  gathering: Gathering;
  className?: string;
  selected?: boolean;
  onSelect?: (gatheringId: string) => void;
}) {
  const isFull = gathering.confirmedCount >= gathering.capacity;
  const isCancelled = gathering.status === "CANCELLED";
  return (
    <Link
      href={`/gatherings/${gathering.gatheringId}`}
      data-gathering-id={gathering.gatheringId}
      data-selected={selected ? "true" : undefined}
      aria-current={selected ? "true" : undefined}
      onClick={
        onSelect
          ? (event) => {
              event.preventDefault();
              onSelect(gathering.gatheringId);
            }
          : undefined
      }
      className={cn(
        "group block overflow-hidden rounded-xl border border-line bg-white shadow-[0_2px_12px_rgba(28,21,16,0.08)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(28,21,16,0.12)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest",
        selected && "border-terracotta ring-2 ring-terracotta/60",
        className,
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <GatheringImage
          gathering={gathering}
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 390px"
        />
        <span className="absolute top-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-ink backdrop-blur-sm">
          {categoryDisplayLabel(gathering.activityType)}
        </span>
        {isCancelled ? (
          <span className="absolute top-3 left-[104px] rounded-full bg-mist px-2.5 py-1 text-xs font-semibold text-muted-text">
            Cancelled
          </span>
        ) : isFull ? (
          <span className="absolute top-3 left-[104px] rounded-full bg-mist px-2.5 py-1 text-xs font-semibold text-muted-text">
            Full
          </span>
        ) : (
          <span className="absolute top-3 left-[104px] rounded-full bg-terracotta px-2.5 py-1 text-xs font-semibold text-white">
            Open
          </span>
        )}
        <span className="absolute top-3 right-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium whitespace-nowrap text-ink backdrop-blur-sm">
          {placesLabel(gathering.confirmedCount, gathering.capacity)}
        </span>
      </div>
      <div className="flex items-start justify-between gap-3 p-4">
        <div className="min-w-0">
          <h3 className="font-display text-[22px] leading-[26px] font-bold text-ink">{gathering.title}</h3>
          <p className="mt-1.5 text-[13px] text-muted-text">{formatCardDate(gathering.startTime)}</p>
          <p className="text-[13px] text-muted-text">
            {gathering.venueName} · {gathering.city}
          </p>
        </div>
        <span
          aria-hidden="true"
          className="mt-1 flex size-9 shrink-0 items-center justify-center rounded-full bg-sage text-forest"
        >
          <HugeiconsIcon icon={UserGroupIcon} size={18} />
        </span>
      </div>
    </Link>
  );
}
