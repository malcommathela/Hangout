import type { Gathering } from "./types";

export interface ApprovedImage {
  src: string;
  alt: string;
  credit: string;
}

export const APPROVED_GATHERING_IMAGES: Record<string, ApprovedImage> = {
  "approved-coffee-fitzrovia": {
    src: "/images/approved/coffee-fitzrovia.jpg",
    alt: "Coffee cups lined up on a shelf in a London coffee shop",
    credit: "Photo: Bex Walton / Wikimedia Commons (CC BY 2.0)",
  },
  "approved-board-games-borough": {
    src: "/images/approved/board-games-borough.jpg",
    alt: "Colourful board game pawns and a red dice on a game board",
    credit: "Photo: Maria Eklind / Wikimedia Commons (CC BY-SA 2.0)",
  },
  "approved-walk-hyde-park": {
    src: "/images/approved/walk-hyde-park.jpg",
    alt: "Friends walking away along a snowy path in Kensington Gardens, London",
    credit: "Photo: CGP Grey / Wikimedia Commons (CC BY 2.0)",
  },
  "approved-walk-hampstead-heath": {
    src: "/images/approved/walk-hampstead-heath.jpg",
    alt: "Two people walking along a tree-lined autumn path on Hampstead Heath",
    credit: "Photo: Garry Knight / Wikimedia Commons (CC BY-SA 2.0)",
  },
};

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
