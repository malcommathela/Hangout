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
  "approved-dinner-vauxhall": {
    src: "/images/approved/approved-dinner-vauxhall.jpg",
    alt: "Friends sharing dinner together around a table",
    credit: "Photo: Monstera Production / Pexels (Free licence)",
  },
  "approved-tate-modern": {
    src: "/images/approved/approved-tate-modern.jpg",
    alt: "Visitors looking at artwork in a gallery",
    credit: "Photo: Fran Augusto / Pexels (Free licence)",
  },
  "approved-photography-leake-street": {
    src: "/images/approved/approved-photography-leake-street.jpg",
    alt: "Person holding a camera ready to take a photograph",
    credit: "Photo: Patrick Cristobal / Pexels (Free licence)",
  },
  "approved-new-to-london-covent-garden": {
    src: "/images/approved/approved-new-to-london-covent-garden.jpg",
    alt: "Cosy London cafe with coffee in a blue cup",
    credit: "Photo: Sergio Mendes / Pexels (Free licence)",
  },
  "approved-walk-greenwich-park": {
    src: "/images/approved/approved-walk-greenwich-park.jpg",
    alt: "Group of people walking across a snow-covered park",
    credit: "Photo: Vitaly Gorbachev / Pexels (Free licence)",
  },
  "approved-natural-history-museum": {
    src: "/images/approved/approved-natural-history-museum.jpg",
    alt: "Visitors leaning over glass display cases in a museum",
    credit: "Photo: gülsüm / Pexels (Free licence)",
  },
  "approved-british-museum": {
    src: "/images/approved/approved-british-museum.jpg",
    alt: "Visitors looking at exhibits in a bright museum gallery",
    credit: "Photo: Roxanne Minnish / Pexels (Free licence)",
  },
  "approved-book-club-piccadilly": {
    src: "/images/approved/approved-book-club-piccadilly.jpg",
    alt: "Group of people reading and discussing books in a library",
    credit: "Photo: Lucas Agustín / Pexels (Free licence)",
  },
  "approved-poetry-marylebone": {
    src: "/images/approved/approved-poetry-marylebone.jpg",
    alt: "People reading books between shelves in a quiet library",
    credit: "Photo: cottonbro studio / Pexels (Free licence)",
  },
  "approved-sketch-regents-park": {
    src: "/images/approved/approved-sketch-regents-park.jpg",
    alt: "Woman sketching in a notebook while sitting outdoors in a park",
    credit: "Photo: Greta Hoffman / Pexels (Free licence)",
  },
  "approved-lunch-spitalfields": {
    src: "/images/approved/approved-lunch-spitalfields.jpg",
    alt: "People sitting at a street food stall eating lunch",
    credit: "Photo: Joaquin Carfagna / Pexels (Free licence)",
  },
  "approved-litter-pick-victoria-park": {
    src: "/images/approved/approved-litter-pick-victoria-park.jpg",
    alt: "Volunteers holding rubbish bags after a park clean-up",
    credit: "Photo: Vitaly Gariev / Pexels (Free licence)",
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
