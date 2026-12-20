export interface SeedHost {
  email: string;
  displayName: string;
  city: string;
  interests: string[];
}

export interface SeedGathering {
  title: string;
  description: string;
  activityType: string;
  venueName: string;
  venueAddress: string;
  neighbourhood: string;
  hostEmail: string;
  daysAhead: number;
  time: string;
  capacity: number;
  imageAssetId: string;
  longitude: number;
  latitude: number;
}

export const SEED_HOSTS: SeedHost[] = [
  { email: "sofia.bennett@seed.hangout.local", displayName: "Sofia Bennett", city: "London", interests: ["Food & drink", "Walks"] },
  { email: "priya.shah@seed.hangout.local", displayName: "Priya Shah", city: "London", interests: ["Coffee", "Books"] },
  { email: "sam.okafor@seed.hangout.local", displayName: "Sam Okafor", city: "London", interests: ["Board games", "Outdoors"] },
  { email: "maya.patel@seed.hangout.local", displayName: "Maya Patel", city: "London", interests: ["Art", "Books"] },
  { email: "alex.chen@seed.hangout.local", displayName: "Alex Chen", city: "London", interests: ["Photography", "Walks"] },
];

export const SEED_PARTICIPANT: SeedHost = {
  email: "jamie.reyes@seed.hangout.local",
  displayName: "Jamie Reyes",
  city: "London",
  interests: ["Coffee", "New to London"],
};

export const SEED_GATHERINGS: SeedGathering[] = [
  {
    title: "Slow coffee and new faces in Fitzrovia",
    description: "A relaxed morning coffee for people who fancy meeting a few new faces without any big agenda. We'll grab a table inside Kaffeine, order whatever takes your fancy, and talk about everything from neighbourhood walks to the books on our shelves. Come as you are — most of us arrived solo the first time too.",
    activityType: "Coffee",
    venueName: "Kaffeine",
    venueAddress: "66 Great Titchfield St, London W1W 7QJ",
    longitude: -0.140333,
    latitude: 51.518473,
    neighbourhood: "Fitzrovia",
    hostEmail: "priya.shah@seed.hangout.local",
    daysAhead: 2,
    time: "10:00",
    capacity: 6,
    imageAssetId: "approved-coffee-fitzrovia",
  },
  {
    title: "Long-table dinner at Bonnington Café",
    description: "A small dinner club around Bonnington Café's communal table in Vauxhall: vegetarian food, candlelight and unhurried conversation with people you have just met. Expect shared dishes, plenty of pauses for stories, and a gentle finish. Everyone pays for their own food and drink; there is no set menu to follow.",
    activityType: "Food & drink",
    venueName: "Bonnington Café",
    venueAddress: "11 Vauxhall Grove, London SW8 1TD",
    longitude: -0.120095,
    latitude: 51.484895,
    neighbourhood: "Vauxhall",
    hostEmail: "sofia.bennett@seed.hangout.local",
    daysAhead: 4,
    time: "19:00",
    capacity: 8,
    imageAssetId: "approved-dinner-vauxhall",
  },
  {
    title: "Board games after work in Borough",
    description: "Proper board games at Bad Moon Cafe, not just Monopoly — though nobody here will judge a brightly coloured classic. We'll pick a couple of friendly gateway games, teach the rules as we go, and keep it social rather than strategic. Hot drinks and snacks are available, and complete beginners are very welcome to just watch a round first.",
    activityType: "Games",
    venueName: "Bad Moon Cafe",
    venueAddress: "159A Great Dover Street, London SE1 4GZ",
    longitude: -0.088639,
    latitude: 51.496913,
    neighbourhood: "Borough",
    hostEmail: "sam.okafor@seed.hangout.local",
    daysAhead: 3,
    time: "18:30",
    capacity: 6,
    imageAssetId: "approved-board-games-borough",
  },
  {
    title: "Hyde Park loop, then hot drinks",
    description: "A brisk but friendly loop of Hyde Park at its quietest, starting at Hyde Park Corner: wide paths, the Serpentine and room to actually talk while we walk. We'll keep an easy pace with plenty of stops, then warm up together with tea or coffee afterwards. Flat, step-free paths most of the way, so come in whatever shoes you are comfortable in.",
    activityType: "Outdoors",
    venueName: "Hyde Park (Hyde Park Corner entrance)",
    venueAddress: "Hyde Park, London W2 2UH",
    longitude: -0.166252,
    latitude: 51.507999,
    neighbourhood: "Westminster",
    hostEmail: "alex.chen@seed.hangout.local",
    daysAhead: 6,
    time: "11:00",
    capacity: 8,
    imageAssetId: "approved-walk-hyde-park",
  },
  {
    title: "Parliament Hill walk and Hampstead coffee",
    description: "Up to Parliament Hill for one of the best free views in London, then a wander down through the quieter corners of Hampstead Heath. The climb is short — the bragging rights are not — and nobody gets left behind on the flat stretches. We'll finish with coffee in Hampstead village, down through the lanes from the Heath's edge.",
    activityType: "Outdoors",
    venueName: "Hampstead Heath (Parliament Hill entrance)",
    venueAddress: "Hampstead Heath, London NW5 1QR",
    longitude: -0.149747,
    latitude: 51.559304,
    neighbourhood: "Hampstead",
    hostEmail: "sofia.bennett@seed.hangout.local",
    daysAhead: 9,
    time: "11:00",
    capacity: 6,
    imageAssetId: "approved-walk-hampstead-heath",
  },
  {
    title: "Greenwich Park wander to the hilltop view",
    description: "A laid-back afternoon in Greenwich Park with a purpose: the rose garden, the deer park fence (the deer stay gloriously unbothered) and that famous hilltop view over the Thames to the towers beyond. Plenty of flat paths too, so it's fine whatever your fitness level. Coffee and cake at the end, obviously.",
    activityType: "Outdoors",
    venueName: "Greenwich Park",
    venueAddress: "Greenwich Park, London SE10 8QY",
    longitude: 0.003008,
    latitude: 51.473,
    neighbourhood: "Greenwich",
    hostEmail: "priya.shah@seed.hangout.local",
    daysAhead: 10,
    time: "12:00",
    capacity: 5,
    imageAssetId: "approved-walk-greenwich-park",
  },
  {
    title: "Tate Modern highlights with a friendly guide-at-heart",
    description: "A small group wander through Tate Modern's Turbine Hall and a few favourite rooms — Monet, Rothko and whatever temporary exhibition catches our eye on the day. No art-history degree required; just bring your curiosity and we'll happily argue about our favourite piece over coffee afterwards. Meet just inside the west entrance, under the big windows.",
    activityType: "Arts & culture",
    venueName: "Tate Modern",
    venueAddress: "Bankside, London SE1 9TG",
    longitude: -0.099374,
    latitude: 51.507618,
    neighbourhood: "Borough",
    hostEmail: "maya.patel@seed.hangout.local",
    daysAhead: 6,
    time: "15:00",
    capacity: 5,
    imageAssetId: "approved-tate-modern",
  },
  {
    title: "Natural History Museum earth halls, together",
    description: "An unhurried morning among the Natural History Museum's dinosaurs, gems and the great blue whale in Hintze Hall. We'll drift between the earth halls and the wildlife galleries, stopping wherever something stops us, rather than trying to see everything. Free entry, plenty of benches, and elevators between floors if stairs aren't your friend. Meet by the main Cromwell Road entrance.",
    activityType: "Arts & culture",
    venueName: "Natural History Museum",
    venueAddress: "Cromwell Road, London SW7 5BD",
    longitude: -0.176868,
    latitude: 51.496564,
    neighbourhood: "South Kensington",
    hostEmail: "alex.chen@seed.hangout.local",
    daysAhead: 5,
    time: "10:30",
    capacity: 6,
    imageAssetId: "approved-natural-history-museum",
  },
  {
    title: "British Museum morning: Rosetta Stone and beyond",
    description: "A gentle first route through the British Museum: the Rosetta Stone, a slow lap of the Egyptian sculpture gallery, and a quiet half hour among the prints and drawings if the group fancies it. This is a highlights wander, not a lecture — we'll browse, compare notes on what surprised us, and decide together where to linger. Entry is free; meet at the Great Russell Street entrance.",
    activityType: "Arts & culture",
    venueName: "British Museum",
    venueAddress: "Great Russell Street, London WC1B 3DG",
    longitude: -0.126848,
    latitude: 51.519364,
    neighbourhood: "Bloomsbury",
    hostEmail: "maya.patel@seed.hangout.local",
    daysAhead: 7,
    time: "10:00",
    capacity: 6,
    imageAssetId: "approved-british-museum",
  },
  {
    title: "Pages & pastries: bring a book you loved",
    description: "Our wandering book club meets among the shelves of Waterstones Piccadilly. Bring one book you adored and tell us why — no homework, no required reading, just good recommendations and a pastry. Especially welcome if you haven't finished anything since school, or if your to-be-read pile is outgrowing your bookshelf.",
    activityType: "Arts & culture",
    venueName: "Waterstones Piccadilly",
    venueAddress: "203/206 Piccadilly, London W1J 9HD",
    longitude: -0.136044,
    latitude: 51.509142,
    neighbourhood: "Westminster",
    hostEmail: "maya.patel@seed.hangout.local",
    daysAhead: 7,
    time: "18:30",
    capacity: 6,
    imageAssetId: "approved-book-club-piccadilly",
  },
  {
    title: "A quiet hour with poetry in Marylebone",
    description: "An evening of favourite poems read aloud in the calm of Daunt Books' Edwardian gallery in Marylebone. Bring a poem you love (yours or someone else's) or just come and listen with a drink in hand. We'll keep it gentle, unhurried and strictly judgement-free, with time to browse the shop's wonderful travel shelves afterwards.",
    activityType: "Arts & culture",
    venueName: "Daunt Books",
    venueAddress: "83-84 Marylebone High Street, London W1U 4QW",
    longitude: -0.152289,
    latitude: 51.520442,
    neighbourhood: "Westminster",
    hostEmail: "sofia.bennett@seed.hangout.local",
    daysAhead: 9,
    time: "18:00",
    capacity: 4,
    imageAssetId: "approved-poetry-marylebone",
  },
  {
    title: "Photography walk: light through Leake Street",
    description: "A golden-hour wander with cameras of every kind — phones very much included — through the Leake Street graffiti tunnel and up to the South Bank for sunset over the river. We'll pause for the tunnel's changing walls, share favourite shots at the end over a drink, and keep everything beginner-friendly and entirely judgement-free. Meet outside the tunnel's Waterloo entrance.",
    activityType: "Arts & culture",
    venueName: "Leake Street Arches",
    venueAddress: "Leake Street, London SE1 7NN",
    longitude: -0.115913,
    latitude: 51.501779,
    neighbourhood: "Waterloo",
    hostEmail: "alex.chen@seed.hangout.local",
    daysAhead: 8,
    time: "17:30",
    capacity: 5,
    imageAssetId: "approved-photography-leake-street",
  },
  {
    title: "Regent's Park sketch crawl",
    description: "Bring a sketchbook (or just a pencil and curiosity) for a slow wander round Regent's Park, stopping to draw the rose garden, the lake and whoever's brave enough to sit still. All levels welcome — wobbly lines are part of the charm, and nobody's work gets judged. We'll finish with coffee if anyone fancies it, back near the Baker Street gates.",
    activityType: "Arts & culture",
    venueName: "Regent's Park",
    venueAddress: "Regent's Park, London NW1 4NR",
    longitude: -0.149917,
    latitude: 51.528444,
    neighbourhood: "Camden",
    hostEmail: "priya.shah@seed.hangout.local",
    daysAhead: 8,
    time: "14:00",
    capacity: 5,
    imageAssetId: "approved-sketch-regents-park",
  },
  {
    title: "Hackney lunch club: bring your appetite",
    description: "A leisurely lunch grazing together among the stalls and food traders of Spitalfields Market — we'll share tasters, find somewhere to sit, and argue happily about the best street-food stall in London. Come hungry, bring small change, and expect to leave with leftovers and new lunch companions. Dietary requirements welcome; there's something for everyone among the traders.",
    activityType: "Food & drink",
    venueName: "Spitalfields Market",
    venueAddress: "65 Brushfield Street, London E1 6AA",
    longitude: -0.075901,
    latitude: 51.519178,
    neighbourhood: "Hackney",
    hostEmail: "sam.okafor@seed.hangout.local",
    daysAhead: 3,
    time: "12:30",
    capacity: 6,
    imageAssetId: "approved-lunch-spitalfields",
  },
  {
    title: "New to London? Coffee in Covent Garden",
    description: "Just arrived in the city and looking for friendly faces? Start here: a proper coffee on the Covent Garden Piazza, a proper chat, and a handful of people who remember exactly how it feels to be new. Bring your questions about neighbourhoods, book clubs, football — anything at all. Everyone's welcome, especially newcomers, and the kettle (metaphorically) is on.",
    activityType: "Coffee",
    venueName: "Covent Garden Piazza",
    venueAddress: "Covent Garden, London WC2E 8BD",
    longitude: -0.121891,
    latitude: 51.511632,
    neighbourhood: "Covent Garden",
    hostEmail: "priya.shah@seed.hangout.local",
    daysAhead: 2,
    time: "10:30",
    capacity: 6,
    imageAssetId: "approved-new-to-london-covent-garden",
  },
  {
    title: "Community litter-pick and coffee in Victoria Park",
    description: "Do a small good deed, meet your neighbours, then earn a coffee. We'll do a friendly hour of litter-picking around Victoria Park (bags and gloves provided), followed by coffee together at a nearby café. A great first gathering if you'd rather have something to do while you chat — walking, bending and talking turn out to go very well together.",
    activityType: "Outdoors",
    venueName: "Victoria Park (Cadogan Terrace entrance)",
    venueAddress: "Victoria Park, London E9 7DE",
    longitude: -0.041905,
    latitude: 51.533453,
    neighbourhood: "Hackney",
    hostEmail: "maya.patel@seed.hangout.local",
    daysAhead: 11,
    time: "10:00",
    capacity: 8,
    imageAssetId: "approved-litter-pick-victoria-park",
  },
];

function londonWallClockMs(date: Date): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return Date.UTC(
    Number(values.year),
    Number(values.month) - 1,
    Number(values.day),
    Number(values.hour),
    Number(values.minute),
    Number(values.second),
  );
}

export function londonIso(daysAhead: number, time: string, now: Date = new Date()): string {
  const londonNow = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const londonValues = Object.fromEntries(londonNow.map((p) => [p.type, p.value]));
  const [hour, minute] = time.split(":").map(Number);
  const wallAsUtc = Date.UTC(
    Number(londonValues.year),
    Number(londonValues.month) - 1,
    Number(londonValues.day) + daysAhead,
    hour,
    minute,
    0,
  );
  let instant = wallAsUtc - (londonWallClockMs(new Date(wallAsUtc)) - wallAsUtc);
  instant = wallAsUtc - (londonWallClockMs(new Date(instant)) - instant);
  return new Date(instant).toISOString();
}

export const SEEDED_REQUESTS: Array<{ gatheringTitle: string; action: "request" | "request-and-approve" }> = [
  { gatheringTitle: "Slow coffee and new faces in Fitzrovia", action: "request" },
  { gatheringTitle: "Board games after work in Borough", action: "request-and-approve" },
  { gatheringTitle: "Pages & pastries: bring a book you loved", action: "request" },
];

export const SEED_TITLES: string[] = SEED_GATHERINGS.map((g) => g.title);

export interface ExistingGatheringLike {
  title: string;
  venueName: string;
  activityType: string;
}

export function normalizeSeedText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function seedGatheringKey(gathering: ExistingGatheringLike): string {
  return [
    normalizeSeedText(gathering.title),
    normalizeSeedText(gathering.venueName),
    normalizeSeedText(gathering.activityType),
  ].join("|");
}

function titleWordJaccard(a: string, b: string): number {
  const wordsA = new Set(normalizeSeedText(a).split(" ").filter(Boolean));
  const wordsB = new Set(normalizeSeedText(b).split(" ").filter(Boolean));
  if (wordsA.size === 0 || wordsB.size === 0) return 0;
  let shared = 0;
  for (const word of wordsA) if (wordsB.has(word)) shared += 1;
  return shared / (wordsA.size + wordsB.size - shared);
}

export function isDuplicateSeedGathering(
  candidate: ExistingGatheringLike,
  existing: ExistingGatheringLike[],
): boolean {
  const candidateKey = seedGatheringKey(candidate);
  const candidateTitle = normalizeSeedText(candidate.title);
  const candidateVenue = normalizeSeedText(candidate.venueName);
  return existing.some((entry) => {
    if (seedGatheringKey(entry) === candidateKey) return true;
    if (normalizeSeedText(entry.title) === candidateTitle) return true;
    return (
      normalizeSeedText(entry.venueName) === candidateVenue &&
      titleWordJaccard(candidate.title, entry.title) >= 0.5
    );
  });
}

export function findSeedDataDuplicates(gatherings: SeedGathering[]): string[] {
  const duplicates: string[] = [];
  const seen = new Set<string>();
  for (const gathering of gatherings) {
    const key = seedGatheringKey(gathering);
    if (seen.has(key)) duplicates.push(`duplicate key: ${gathering.title}`);
    seen.add(key);
  }
  for (let i = 0; i < gatherings.length; i += 1) {
    for (let j = i + 1; j < gatherings.length; j += 1) {
      const a = gatherings[i];
      const b = gatherings[j];
      if (normalizeSeedText(a.venueName) === normalizeSeedText(b.venueName) && a.activityType === b.activityType) {
        duplicates.push(`same venue and activity: ${a.title} / ${b.title}`);
      }
      if (titleWordJaccard(a.title, b.title) >= 0.8) {
        duplicates.push(`near-identical titles: ${a.title} / ${b.title}`);
      }
    }
  }
  return duplicates;
}
