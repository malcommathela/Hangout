import type { Gathering } from "./types";

export interface ApprovedImage {
  src: string;
  alt: string;
  credit: string;
}

export const APPROVED_GATHERING_IMAGES: Record<string, ApprovedImage> = {};

export function gatheringImage(
  gathering: Pick<Gathering, "imageAssetId">,
): ApprovedImage | null {
  if (!gathering.imageAssetId) return null;
  return APPROVED_GATHERING_IMAGES[gathering.imageAssetId] ?? null;
}

export function findDuplicateImageAssignments(
  gatherings: Array<Pick<Gathering, "imageAssetId">>,
): string[] {
  const counts = new Map<string, number>();
  for (const gathering of gatherings) {
    if (!gathering.imageAssetId) continue;
    counts.set(gathering.imageAssetId, (counts.get(gathering.imageAssetId) ?? 0) + 1);
  }
  return [...counts.entries()].filter(([, count]) => count > 1).map(([id]) => id);
}
