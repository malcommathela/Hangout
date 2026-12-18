const KEY = "hh.saved.v1";

export function getSavedIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

export function toggleSavedId(gatheringId: string): string[] {
  const ids = getSavedIds();
  const next = ids.includes(gatheringId) ? ids.filter((id) => id !== gatheringId) : [...ids, gatheringId];
  window.localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

export function isSavedId(gatheringId: string): boolean {
  return getSavedIds().includes(gatheringId);
}
