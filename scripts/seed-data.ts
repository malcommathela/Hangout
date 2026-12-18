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
    description: "A relaxed morning coffee for people who fancy meeting a few new faces without any big agenda. We'll grab a table inside, order whatever takes your fancy, and talk about everything from neighbourhood walks to the books on our shelves. Come as you are — most of us arrived solo the first time too.",
    activityType: "Coffee",
    venueName: "Kaffeine",
    venueAddress: "66 Great Titchfield St, London W1W 7QJ",
    neighbourhood: "Fitzrovia",
    hostEmail: "priya.shah@seed.hangout.local",
    daysAhead: 2,
    time: "10:00",
    capacity: 6,
  },
  {
    title: "Winter supper at a long communal table",
    description: "A cosy winter dinners club in Vauxhall: good vegetarian food, candlelight and unhurried conversation. We'll share a table, swap stories about the season, and head home warmed up. Please just pay for your own food and drink — there's no set menu you have to follow.",
    activityType: "Food & drink",
    venueName: "Bonnington Café",
    venueAddress: "11 Vauxhall Grove, London SW8 1TD",
    neighbourhood: "Vauxhall",
    hostEmail: "sofia.bennett@seed.hangout.local",
    daysAhead: 4,
    time: "19:00",
    capacity: 8,
  },
  {
    title: "Board games after work in Borough",
    description: "Proper board games, not just Monopoly — though we won't judge anyone who suggests it. We'll pick a couple of friendly gateway games and teach the rules as we go, so complete beginners are very welcome. Hot drinks and snacks are available at the café.",
    activityType: "Games",
    venueName: "Bad Moon Cafe",
    venueAddress: "159A Great Dover Street, London SE1 4GZ",
    neighbourhood: "Borough",
    hostEmail: "sam.okafor@seed.hangout.local",
    daysAhead: 3,
    time: "18:30",
    capacity: 6,
  },
  {
    title: "Beginner board games by the South Bank",
    description: "New to board game cafés? This is the gentle on-ramp: we'll start with short, laugh-out-loud games and work up to something with a little more strategy for anyone who wants it. Losers buy the next round of hot chocolate. All welcome, no experience needed.",
    activityType: "Games",
    venueName: "Draughts Waterloo",
    venueAddress: "Arch 16, Leake Street, London SE1 7NN",
    neighbourhood: "Waterloo",
    hostEmail: "sam.okafor@seed.hangout.local",
    daysAhead: 5,
    time: "19:00",
    capacity: 8,
  },
  {
    title: "Winter walk in Hyde Park, hot drinks after",
    description: "A brisk, friendly loop of Hyde Park at its quietest — bare trees, winter light and the Serpentine looking its moody best. We'll walk at an easy pace with plenty of stops, then warm up with tea or coffee together afterwards. Wrap up warm; the company will do the rest.",
    activityType: "Outdoors",
    venueName: "Hyde Park (Hyde Park Corner entrance)",
    venueAddress: "Hyde Park, London W2 2UH",
    neighbourhood: "Westminster",
    hostEmail: "alex.chen@seed.hangout.local",
    daysAhead: 6,
    time: "11:00",
    capacity: 8,
  },
  {
    title: "St James's Park loop for new Londoners",
    description: "New to the city and still finding your feet? Join a small group for a gentle loop of St James's Park, with palace views and pelicans for company. It's a lovely low-pressure way to meet people and pick up a few local recommendations along the way.",
    activityType: "Outdoors",
    venueName: "St James's Park",
    venueAddress: "St James's Park, London SW1A 2BJ",
    neighbourhood: "Westminster",
    hostEmail: "maya.patel@seed.hangout.local",
    daysAhead: 7,
    time: "10:30",
    capacity: 6,
  },
  {
    title: "Regent's Park sketch crawl",
    description: "Bring a sketchbook (or just a pencil and curiosity) for a slow wander round Regent's Park, stopping to draw the rose garden, the lake and whoever's brave enough to sit still. All levels welcome — wobbly lines are part of the charm. We'll finish with coffee if anyone fancies it.",
    activityType: "Arts & culture",
    venueName: "Regent's Park",
    venueAddress: "Regent's Park, London NW1 4NR",
    neighbourhood: "Camden",
    hostEmail: "alex.chen@seed.hangout.local",
    daysAhead: 8,
    time: "14:00",
    capacity: 5,
  },
  {
    title: "Hampstead Heath hill walk and coffee",
    description: "Up to Parliament Hill for one of the best free views in London, then a wander down through Hampstead Heath's quieter corners. We'll keep the pace gentle and stop for coffee in Hampstead village afterwards. The hill is short — the bragging rights are not.",
    activityType: "Outdoors",
    venueName: "Hampstead Heath (Parliament Hill entrance)",
    venueAddress: "Hampstead Heath, London NW5 1QR",
    neighbourhood: "Hampstead",
    hostEmail: "sofia.bennett@seed.hangout.local",
    daysAhead: 9,
    time: "11:00",
    capacity: 6,
  },
  {
    title: "Greenwich Park views and a gentle wander",
    description: "A laid-back afternoon in Greenwich Park: the rose garden, the deer park fence (the deer stay gloriously unbothered), and that famous hilltop view over the Thames. Plenty of flat paths too, so it's fine whatever your fitness level. Coffee and cake at the end, obviously.",
    activityType: "Outdoors",
    venueName: "Greenwich Park",
    venueAddress: "Greenwich Park, London SE10 8QY",
    neighbourhood: "Greenwich",
    hostEmail: "priya.shah@seed.hangout.local",
    daysAhead: 10,
    time: "12:00",
    capacity: 5,
  },
  {
    title: "Victoria Park Sunday wander",
    description: "A slow Sunday loop of Victoria Park — the lake, the fountain and the pagoda — followed by coffee and people-watching. East London's loveliest park is made for lingering, and this group is all about meeting a few nearby faces at an unhurried pace.",
    activityType: "Outdoors",
    venueName: "Victoria Park (Cadogan Terrace entrance)",
    venueAddress: "Victoria Park, London E9 7DE",
    neighbourhood: "Hackney",
    hostEmail: "sam.okafor@seed.hangout.local",
    daysAhead: 4,
    time: "11:00",
    capacity: 7,
  },
  {
    title: "Tate Modern highlights with a friendly guide-at-heart",
    description: "A small group wander through Tate Modern's Turbines and a few favourite rooms — Monet, Rothko and whatever temporary exhibition catches our eye. No art-history degree required; just bring your curiosity and we'll happily argue about our favourite piece over coffee afterwards.",
    activityType: "Arts & culture",
    venueName: "Tate Modern",
    venueAddress: "Bankside, London SE1 9TG",
    neighbourhood: "Borough",
    hostEmail: "maya.patel@seed.hangout.local",
    daysAhead: 6,
    time: "15:00",
    capacity: 5,
  },
  {
    title: "Pages & pastries: bring a book you loved",
    description: "Our wandering book club meets among the shelves of Waterstones Piccadilly. Bring one book you adored and tell us why — no homework, no required reading, just good recommendations and a pastry. Especially welcome if you haven't finished anything since school.",
    activityType: "Arts & culture",
    venueName: "Waterstones Piccadilly",
    venueAddress: "203/206 Piccadilly, London W1J 9HD",
    neighbourhood: "Westminster",
    hostEmail: "maya.patel@seed.hangout.local",
    daysAhead: 7,
    time: "18:30",
    capacity: 6,
  },
  {
    title: "A quiet hour with poetry in Marylebone",
    description: "An evening of favourite poems read aloud in the calm of Daunt Books' Edwardian gallery. Bring a poem you love (yours or someone else's) or just come and listen. We'll keep it gentle, unhurried and strictly judgement-free.",
    activityType: "Arts & culture",
    venueName: "Daunt Books",
    venueAddress: "83-84 Marylebone High Street, London W1U 4QW",
    neighbourhood: "Westminster",
    hostEmail: "sofia.bennett@seed.hangout.local",
    daysAhead: 9,
    time: "18:00",
    capacity: 4,
  },
  {
    title: "Christmas market wander and mulled drinks on the South Bank",
    description: "An festive evening stroll along the South Bank as the winter lights come on: market stalls, the river glittering, and a mulled drink (or hot chocolate) in hand. We'll wander at whatever pace suits the group and duck into the market hall if the weather fancies testing us.",
    activityType: "Outdoors",
    venueName: "Southbank Centre",
    venueAddress: "Queen Elizabeth Walk, London SE1 8XX",
    neighbourhood: "Waterloo",
    hostEmail: "alex.chen@seed.hangout.local",
    daysAhead: 12,
    time: "17:00",
    capacity: 8,
  },
  {
    title: "New to London? Coffee in Covent Garden",
    description: "Just arrived in the city and looking for friendly faces? Start here: a proper coffee, a proper chat, and a handful of people who remember exactly how it feels to be new. Bring your questions about neighbourhoods, book clubs, football — anything. Everyone's welcome, especially newcomers.",
    activityType: "Coffee",
    venueName: "Covent Garden Piazza",
    venueAddress: "Covent Garden, London WC2E 8BD",
    neighbourhood: "Covent Garden",
    hostEmail: "priya.shah@seed.hangout.local",
    daysAhead: 2,
    time: "10:30",
    capacity: 6,
  },
  {
    title: "Hackney lunch club: bring your appetite",
    description: "A leisurely lunch among the stalls and food traders of Spitalfields Market — we'll graze together, share tasters, and argue happily about the best street-food stall in London. Come hungry, bring small change, and expect to leave with leftovers and new lunch companions.",
    activityType: "Food & drink",
    venueName: "Spitalfields Market",
    venueAddress: "65 Brushfield Street, London E1 6AA",
    neighbourhood: "Hackney",
    hostEmail: "sam.okafor@seed.hangout.local",
    daysAhead: 3,
    time: "12:30",
    capacity: 6,
  },
  {
    title: "Photography walk: light through Leake Street",
    description: "A golden-hour wander with cameras of every kind — phones very much included — through the Leake Street graffiti tunnel and up to the South Bank for sunset over the river. We'll share favourite shots at the end over a drink. Beginner-friendly and entirely judgement-free.",
    activityType: "Arts & culture",
    venueName: "Leake Street Arches (meet outside Draughts Waterloo)",
    venueAddress: "Arch 16, Leake Street, London SE1 7NN",
    neighbourhood: "Waterloo",
    hostEmail: "alex.chen@seed.hangout.local",
    daysAhead: 8,
    time: "17:30",
    capacity: 5,
  },
  {
    title: "Community litter-pick and coffee in Victoria Park",
    description: "Do a small good deed, meet your neighbours, then earn a coffee. We'll do a friendly hour of litter-picking around Victoria Park (bags and gloves provided), followed by coffee together. Great first gathering if you'd rather have something to do while you chat.",
    activityType: "Outdoors",
    venueName: "Victoria Park (Cadogan Terrace entrance)",
    venueAddress: "Victoria Park, London E9 7DE",
    neighbourhood: "Hackney",
    hostEmail: "maya.patel@seed.hangout.local",
    daysAhead: 11,
    time: "10:00",
    capacity: 8,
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
  { gatheringTitle: "Beginner board games by the South Bank", action: "request-and-approve" },
  { gatheringTitle: "Pages & pastries: bring a book you loved", action: "request" },
];

export const SEED_TITLES: string[] = SEED_GATHERINGS.map((g) => g.title);
