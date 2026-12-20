import { beforeEach, describe, expect, it } from "vitest";
import { createHandler } from "../src/app";
import { FakeRepository } from "./fake-repository";
import { event, parseBody } from "./helpers";

function future(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

function gatheringBody(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    title: "Park picnic",
    description: "Bring snacks",
    activityType: "outdoors",
    venueName: "Central Park",
    venueAddress: "1 Park Lane",
    city: "London",
    startTime: future(2),
    capacity: 5,
    ...overrides,
  });
}

describe("gatherings", () => {
  let repository: FakeRepository;
  let handler: ReturnType<typeof createHandler>;

  beforeEach(() => {
    repository = new FakeRepository();
    handler = createHandler(repository);
  });

  async function create(
    sub = "host-1",
    overrides: Record<string, unknown> = {},
  ) {
    return handler(
      event({
        httpMethod: "POST",
        path: "/gatherings",
        sub,
        body: gatheringBody(overrides),
      }),
    );
  }

  it("requires authentication to create a gathering", async () => {
    const result = await handler(
      event({ httpMethod: "POST", path: "/gatherings", body: gatheringBody() }),
    );
    expect(result.statusCode).toBe(401);
  });

  it("creates a gathering whose host is derived from the token", async () => {
    const result = await create();
    expect(result.statusCode).toBe(201);
    const body = parseBody(result) as { gathering: Record<string, unknown> };
    expect(body.gathering).toMatchObject({
      title: "Park picnic",
      city: "London",
      status: "OPEN",
      confirmedCount: 0,
    });
    expect(body.gathering).not.toHaveProperty("hostId");
    expect(
      repository.gatherings.get(String(body.gathering.gatheringId))?.hostId,
    ).toBe("host-1");
  });

  it("stores and returns a per-gathering imageAssetId", async () => {
    const created = await create("host-1", {
      imageAssetId: "pending-coffee-fitzrovia",
    });
    expect(created.statusCode).toBe(201);
    const createdBody = parseBody(created) as {
      gathering: Record<string, unknown>;
    };
    expect(createdBody.gathering.imageAssetId).toBe("pending-coffee-fitzrovia");
    const id = String(createdBody.gathering.gatheringId);
    expect(repository.gatherings.get(id)?.imageAssetId).toBe(
      "pending-coffee-fitzrovia",
    );

    const found = await handler(
      event({ httpMethod: "GET", path: `/gatherings/${id}` }),
    );
    expect(parseBody(found)).toMatchObject({
      gathering: { imageAssetId: "pending-coffee-fitzrovia" },
    });

    const list = await handler(
      event({ httpMethod: "GET", path: "/gatherings" }),
    );
    expect(parseBody(list)).toMatchObject({
      gatherings: [{ imageAssetId: "pending-coffee-fitzrovia" }],
    });
  });

  it("rejects malformed imageAssetId values and omits the field when absent", async () => {
    expect(
      (await create("host-1", { imageAssetId: "Bad ID!" })).statusCode,
    ).toBe(400);
    expect(
      (await create("host-1", { imageAssetId: "../escape" })).statusCode,
    ).toBe(400);
    expect((await create("host-1", { imageAssetId: "" })).statusCode).toBe(400);
    const created = await create("host-1");
    expect(parseBody(created)).not.toMatchObject({
      gathering: { imageAssetId: expect.anything() },
    });
  });

  it("stores and returns venue coordinates when both are provided", async () => {
    const created = await create("host-1", {
      longitude: -0.1278,
      latitude: 51.5074,
    });
    expect(created.statusCode).toBe(201);
    const body = parseBody(created) as {
      gathering: Record<string, unknown>;
    };
    expect(body.gathering.longitude).toBe(-0.1278);
    expect(body.gathering.latitude).toBe(51.5074);
    const id = String(body.gathering.gatheringId);
    expect(repository.gatherings.get(id)?.longitude).toBe(-0.1278);

    const found = await handler(
      event({ httpMethod: "GET", path: `/gatherings/${id}` }),
    );
    expect(parseBody(found)).toMatchObject({
      gathering: { longitude: -0.1278, latitude: 51.5074 },
    });
    const list = await handler(
      event({ httpMethod: "GET", path: "/gatherings" }),
    );
    expect(parseBody(list)).toMatchObject({
      gatherings: [{ longitude: -0.1278, latitude: 51.5074 }],
    });
  });

  it("omits coordinates when absent and rejects partial or out-of-range pairs", async () => {
    const created = await create("host-1");
    const body = parseBody(created) as {
      gathering: Record<string, unknown>;
    };
    expect(body.gathering).not.toHaveProperty("longitude");
    expect(body.gathering).not.toHaveProperty("latitude");

    expect(
      (await create("host-1", { longitude: -0.1278 })).statusCode,
    ).toBe(400);
    expect((await create("host-1", { latitude: 51.5074 })).statusCode).toBe(
      400,
    );
    expect(
      (await create("host-1", { longitude: 181, latitude: 51.5074 }))
        .statusCode,
    ).toBe(400);
    expect(
      (await create("host-1", { longitude: -0.1278, latitude: -91 }))
        .statusCode,
    ).toBe(400);
    expect(
      (await create("host-1", { longitude: "west", latitude: 51.5074 }))
        .statusCode,
    ).toBe(400);
  });

  it("rejects a client-supplied hostId", async () => {
    const result = await create("host-1", { hostId: "someone-else" });
    expect(result.statusCode).toBe(400);
  });

  it("validates capacity, required fields and future startTime", async () => {
    expect((await create("host-1", { capacity: 0 })).statusCode).toBe(400);
    expect((await create("host-1", { capacity: 2.5 })).statusCode).toBe(400);
    expect((await create("host-1", { title: "" })).statusCode).toBe(400);
    expect(
      (
        await create("host-1", {
          startTime: new Date(Date.now() - 1000).toISOString(),
        })
      ).statusCode,
    ).toBe(400);
    expect(
      (await create("host-1", { startTime: "not-a-date" })).statusCode,
    ).toBe(400);
  });

  it("lists open gatherings with city and activityType filters without private data", async () => {
    await create("host-1");
    await create("host-1", {
      title: "Gallery visit",
      city: "Paris",
      activityType: "art",
      startTime: future(3),
    });

    const all = await handler(
      event({ httpMethod: "GET", path: "/gatherings" }),
    );
    expect(all.statusCode).toBe(200);
    const allBody = parseBody(all) as {
      gatherings: Array<Record<string, unknown>>;
    };
    expect(allBody.gatherings).toHaveLength(2);
    expect(allBody.gatherings[0]).not.toHaveProperty("hostId");

    const london = await handler(
      event({
        httpMethod: "GET",
        path: "/gatherings",
        queryStringParameters: { city: "london" },
      }),
    );
    const londonBody = parseBody(london) as { gatherings: unknown[] };
    expect(londonBody.gatherings).toHaveLength(1);

    const art = await handler(
      event({
        httpMethod: "GET",
        path: "/gatherings",
        queryStringParameters: { activityType: "art" },
      }),
    );
    expect(
      (parseBody(art) as { gatherings: unknown[] }).gatherings,
    ).toHaveLength(1);

    const none = await handler(
      event({
        httpMethod: "GET",
        path: "/gatherings",
        queryStringParameters: { city: "Berlin" },
      }),
    );
    expect(
      (parseBody(none) as { gatherings: unknown[] }).gatherings,
    ).toHaveLength(0);
  });

  it("paginates discovery results with a cursor", async () => {
    await create("host-1", { title: "One", startTime: future(1) });
    await create("host-1", { title: "Two", startTime: future(2) });
    await create("host-1", { title: "Three", startTime: future(3) });

    const page1 = await handler(
      event({
        httpMethod: "GET",
        path: "/gatherings",
        queryStringParameters: { limit: "2" },
      }),
    );
    const page1Body = parseBody(page1) as {
      gatherings: Array<{ title: string }>;
      nextCursor?: string;
    };
    expect(page1Body.gatherings.map((g) => g.title)).toEqual(["One", "Two"]);
    expect(page1Body.nextCursor).toBeTruthy();

    const page2 = await handler(
      event({
        httpMethod: "GET",
        path: "/gatherings",
        queryStringParameters: { limit: "2", cursor: page1Body.nextCursor },
      }),
    );
    const page2Body = parseBody(page2) as {
      gatherings: Array<{ title: string }>;
      nextCursor?: string;
    };
    expect(page2Body.gatherings.map((g) => g.title)).toEqual(["Three"]);
    expect(page2Body.nextCursor).toBeUndefined();
  });

  it("rejects invalid discovery query parameters", async () => {
    const result = await handler(
      event({
        httpMethod: "GET",
        path: "/gatherings",
        queryStringParameters: { limit: "0" },
      }),
    );
    expect(result.statusCode).toBe(400);
  });

  it("retrieves gathering details and 404s for unknown ids", async () => {
    const created = await create();
    const id = String(
      (parseBody(created) as { gathering: { gatheringId: string } }).gathering
        .gatheringId,
    );
    const found = await handler(
      event({ httpMethod: "GET", path: `/gatherings/${id}` }),
    );
    expect(found.statusCode).toBe(200);
    expect(found.body).not.toContain("host-1");

    const missing = await handler(
      event({ httpMethod: "GET", path: "/gatherings/nope" }),
    );
    expect(missing.statusCode).toBe(404);
  });

  it("only the host can cancel, and cancelled gatherings leave discovery", async () => {
    const created = await create();
    const id = String(
      (parseBody(created) as { gathering: { gatheringId: string } }).gathering
        .gatheringId,
    );

    const unauthenticated = await handler(
      event({ httpMethod: "POST", path: `/gatherings/${id}/cancel` }),
    );
    expect(unauthenticated.statusCode).toBe(401);

    const nonHost = await handler(
      event({
        httpMethod: "POST",
        path: `/gatherings/${id}/cancel`,
        sub: "other-user",
      }),
    );
    expect(nonHost.statusCode).toBe(403);

    const byHost = await handler(
      event({
        httpMethod: "POST",
        path: `/gatherings/${id}/cancel`,
        sub: "host-1",
      }),
    );
    expect(byHost.statusCode).toBe(200);
    expect(parseBody(byHost)).toMatchObject({
      gathering: { status: "CANCELLED" },
    });

    const again = await handler(
      event({
        httpMethod: "POST",
        path: `/gatherings/${id}/cancel`,
        sub: "host-1",
      }),
    );
    expect(again.statusCode).toBe(409);

    const list = await handler(
      event({ httpMethod: "GET", path: "/gatherings" }),
    );
    expect(
      (parseBody(list) as { gatherings: unknown[] }).gatherings,
    ).toHaveLength(0);
  });
});
