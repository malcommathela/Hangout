import { describe, expect, it } from "vitest";
import {
  findSeedDataDuplicates,
  isDuplicateSeedGathering,
  londonIso,
  normalizeSeedText,
  SEED_GATHERINGS,
  SEED_HOSTS,
  SEED_TITLES,
  SEEDED_REQUESTS,
} from "../scripts/seed-data";

describe("London seed data", () => {
  it("contains 15-20 gatherings with unique titles", () => {
    expect(SEED_GATHERINGS.length).toBeGreaterThanOrEqual(15);
    expect(SEED_GATHERINGS.length).toBeLessThanOrEqual(20);
    expect(new Set(SEED_TITLES).size).toBe(SEED_GATHERINGS.length);
  });

  it("has no exact or near-duplicate gatherings", () => {
    expect(findSeedDataDuplicates(SEED_GATHERINGS)).toEqual([]);
    const venueActivity = SEED_GATHERINGS.map(
      (g) => `${normalizeSeedText(g.venueName)}|${g.activityType}`,
    );
    expect(new Set(venueActivity).size).toBe(venueActivity.length);
    const venues = SEED_GATHERINGS.map((g) => normalizeSeedText(g.venueName));
    expect(new Set(venues).size).toBe(venues.length);
    expect(new Set(SEED_GATHERINGS.map((g) => normalizeSeedText(g.description))).size).toBe(
      SEED_GATHERINGS.length,
    );
    for (const seeded of SEEDED_REQUESTS) {
      expect(SEED_TITLES, seeded.gatheringTitle).toContain(seeded.gatheringTitle);
    }
  });

  it("assigns each gathering a unique, well-formed image slot", () => {
    const ids = SEED_GATHERINGS.map((g) => g.imageAssetId);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9][a-z0-9-]{1,63}$/);
  });

  it("detects duplicates the way the seed command skips them", () => {
    const candidate = {
      title: "Board games after work in Borough",
      venueName: "Bad Moon Cafe",
      activityType: "Games",
    };
    expect(isDuplicateSeedGathering(candidate, SEED_GATHERINGS)).toBe(true);
    expect(
      isDuplicateSeedGathering({ ...candidate, venueName: "Somewhere Else" }, SEED_GATHERINGS),
    ).toBe(true);
    expect(
      isDuplicateSeedGathering(
        {
          title: "Board games after work in Borough tonight",
          venueName: "Bad Moon Cafe",
          activityType: "Games",
        },
        SEED_GATHERINGS,
      ),
    ).toBe(true);
    expect(
      isDuplicateSeedGathering(
        {
          title: "Silent disco picnic in Peckham",
          venueName: "Peckham Rye Park",
          activityType: "Outdoors",
        },
        SEED_GATHERINGS,
      ),
    ).toBe(false);
  });

  it("gives every gathering a valid host, venue, capacity and future London time", () => {
    const hostEmails = new Set(SEED_HOSTS.map((h) => h.email));
    const now = new Date();
    for (const gathering of SEED_GATHERINGS) {
      expect(hostEmails.has(gathering.hostEmail), gathering.title).toBe(true);
      expect(gathering.venueName.length, gathering.title).toBeGreaterThan(0);
      expect(gathering.venueAddress, gathering.title).toContain("London");
      expect(gathering.capacity, gathering.title).toBeGreaterThanOrEqual(3);
      expect(gathering.capacity, gathering.title).toBeLessThanOrEqual(8);
      expect(gathering.description.length, gathering.title).toBeGreaterThan(80);
      const iso = londonIso(gathering.daysAhead, gathering.time, now);
      expect(new Date(iso).getTime(), gathering.title).toBeGreaterThan(now.getTime());
    }
  });

  it("gives every gathering in-range London venue coordinates", () => {
    for (const gathering of SEED_GATHERINGS) {
      expect(gathering.longitude, gathering.title).toBeGreaterThanOrEqual(-180);
      expect(gathering.longitude, gathering.title).toBeLessThanOrEqual(180);
      expect(gathering.latitude, gathering.title).toBeGreaterThanOrEqual(-90);
      expect(gathering.latitude, gathering.title).toBeLessThanOrEqual(90);
      expect(gathering.latitude, gathering.title).toBeGreaterThan(51);
      expect(gathering.latitude, gathering.title).toBeLessThan(52);
      expect(gathering.longitude, gathering.title).toBeGreaterThan(-1);
      expect(gathering.longitude, gathering.title).toBeLessThan(1);
    }
    const points = SEED_GATHERINGS.map((g) => `${g.longitude},${g.latitude}`);
    expect(new Set(points).size).toBe(points.length);
  });

  it("covers the requested activity mix in London neighbourhoods", () => {
    const activities = new Set(SEED_GATHERINGS.map((g) => g.activityType));
    expect(activities.has("Coffee")).toBe(true);
    expect(activities.has("Food & drink")).toBe(true);
    expect(activities.has("Games")).toBe(true);
    expect(activities.has("Outdoors")).toBe(true);
    expect(activities.has("Arts & culture")).toBe(true);
    const neighbourhoods = new Set(SEED_GATHERINGS.map((g) => g.neighbourhood));
    for (const area of ["Fitzrovia", "Borough", "Waterloo", "Westminster", "Hackney", "Greenwich"]) {
      expect(neighbourhoods.has(area), area).toBe(true);
    }
  });

  it("converts a London wall-clock time to the correct UTC instant in winter and summer", () => {
    const winter = londonIso(1, "10:00", new Date("2026-01-15T12:00:00Z"));
    expect(winter).toBe("2026-01-16T10:00:00.000Z");
    const summer = londonIso(1, "10:00", new Date("2026-07-15T12:00:00Z"));
    expect(summer).toBe("2026-07-16T09:00:00.000Z");
  });
});
