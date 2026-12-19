export function formatDateLabel(iso: string): string {
  const date = new Date(iso);
  const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short" }).format(date).toUpperCase();
  const month = new Intl.DateTimeFormat("en-GB", { month: "short" }).format(date).toUpperCase();
  const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(date).toUpperCase();
  return `${weekday}, ${month} ${date.getDate()} · ${time}`;
}

export function formatLongDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
}

export function formatTimeRange(iso: string): string {
  const start = new Date(iso);
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  const fmt = (d: Date) =>
    new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(d).toUpperCase();
  return `${fmt(start)}–${fmt(end)}`;
}

export function placesLabel(confirmedCount: number, capacity: number): string {
  const left = Math.max(capacity - confirmedCount, 0);
  if (left === 0) return "Gathering full";
  if (left === 1) return "1 spot left";
  return `${left} spots left`;
}

export function formatCardDate(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} • ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function categoryDisplayLabel(activityType: string): string {
  if (activityType === "Food & drink") return "Dining";
  if (activityType === "Arts & culture") return "Culture";
  return activityType;
}

export function imageForActivity(activityType: string, title = ""): string {
  const text = `${activityType} ${title}`.toLowerCase();
  if (text.includes("board game") || text.includes("games")) return "/images/seed/board-games.jpg";
  if (text.includes("photograph")) return "/images/seed/photography.jpg";
  if (text.includes("museum") || text.includes("gallery") || text.includes("tate")) return "/images/seed/gallery.jpg";
  if (text.includes("sketch") || text.includes("draw")) return "/images/sketch.png";
  if (text.includes("winter") || text.includes("christmas")) return "/images/seed/winter-walk.jpg";
  if (text.includes("supper") || text.includes("dinner")) return "/images/seed/dinner.jpg";
  if (text.includes("walk") || text.includes("outdoor") || text.includes("park")) return "/images/walk.png";
  if (text.includes("book") || text.includes("read") || text.includes("poetry")) return "/images/books.png";
  if (text.includes("art")) return "/images/sketch.png";
  if (text.includes("food") || text.includes("meal") || text.includes("lunch")) return "/images/supper.png";
  if (text.includes("new to london")) return "/images/seed/london-cafe.jpg";
  if (text.includes("coffee")) return "/images/coffee.png";
  return "/images/landing.png";
}

export function activityLabel(activityType: string): string {
  return activityType.toUpperCase();
}
