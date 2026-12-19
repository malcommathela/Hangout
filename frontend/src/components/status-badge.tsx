import { cn } from "@/lib/utils";

const styles: Record<string, string> = {
  OPEN: "bg-blush text-terracotta",
  PENDING: "bg-butter text-ink",
  APPROVED: "bg-sage text-ink",
  DECLINED: "bg-blush text-terracotta",
  CANCELLED: "bg-mist text-muted-text",
  HOSTING: "bg-sage text-ink",
};

const labels: Record<string, string> = {
  OPEN: "Open",
  PENDING: "Pending",
  APPROVED: "Approved",
  DECLINED: "Declined",
  CANCELLED: "Cancelled",
  HOSTING: "Hosting",
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap",
        styles[status] ?? "bg-mist text-muted-text",
        className,
      )}
    >
      {labels[status] ?? status}
    </span>
  );
}
