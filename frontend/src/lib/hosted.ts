const KEY = "hh.hosted.v1";

export function getHostedIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

export function rememberHostedId(gatheringId: string): void {
  const ids = getHostedIds();
  if (!ids.includes(gatheringId)) {
    window.localStorage.setItem(KEY, JSON.stringify([...ids, gatheringId]));
  }
}

export async function loadHostedGatherings(
  token: string,
  loadGathering: (id: string) => Promise<{ gathering: import("./types").Gathering }>,
  probeParticipations: (id: string) => Promise<unknown>,
  listOpen: () => Promise<{ gatherings: import("./types").Gathering[] }>,
): Promise<import("./types").Gathering[]> {
  const byId = new Map<string, import("./types").Gathering>();
  const tracked = getHostedIds();
  const trackedResults = await Promise.allSettled(tracked.map((id) => loadGathering(id)));
  for (const result of trackedResults) {
    if (result.status === "fulfilled") byId.set(result.value.gathering.gatheringId, result.value.gathering);
  }
  try {
    const open = await listOpen();
    const unknown = open.gatherings.filter((g) => !byId.has(g.gatheringId));
    const probes = await Promise.allSettled(unknown.map((g) => probeParticipations(g.gatheringId)));
    probes.forEach((result, index) => {
      if (result.status === "fulfilled") {
        const gathering = unknown[index];
        byId.set(gathering.gatheringId, gathering);
      }
    });
  } catch {
    // Open-list probing is best effort; tracked gatherings above remain available.
  }
  return [...byId.values()].sort((a, b) => a.startTime.localeCompare(b.startTime));
}
