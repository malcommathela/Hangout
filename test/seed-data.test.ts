import { describe, expect, it } from "vitest";
import { londonIso, SEED_GATHERINGS, SEED_HOSTS, SEED_TITLES } from "../scripts/seed-data";

describe("London seed data", () => {
  it("contains 15-20 gatherings with unique titles", () => {
    expect(SEED_GATHERINGS.length).toBeGreaterThanOrEqual(15);
    expect(SEED_GATHERINGS.length).toBeLessThanOrEqual(20);
    expect(new Set(SEED_TITLES).size).toBe(SEED_GATHERINGS.length);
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

  it("covers the requested activity mix in London neighbourhoods", () => {
    const activities = new Set(SEED_GATHERINGS.map((g) => g.activityType));
    expect(activities.has("Coffee")).toBe(true);
    expect(activities.has("Food & drink")).toBe(true);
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
