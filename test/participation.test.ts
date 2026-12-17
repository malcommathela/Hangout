import { beforeEach, describe, expect, it } from "vitest";
import { createHandler } from "../src/app";
import { FakeRepository } from "./fake-repository";
import { event, parseBody } from "./helpers";

function future(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

describe("participations", () => {
  let repository: FakeRepository;
  let handler: ReturnType<typeof createHandler>;
  let gatheringId: string;

  beforeEach(async () => {
    repository = new FakeRepository();
    handler = createHandler(repository);
    const created = await handler(
      event({
        httpMethod: "POST",
        path: "/gatherings",
        sub: "host-1",
        body: JSON.stringify({
          title: "Park picnic",
          description: "Bring snacks",
          activityType: "outdoors",
          venueName: "Central Park",
          venueAddress: "1 Park Lane",
          city: "London",
          startTime: future(2),
          capacity: 1,
        }),
      }),
    );
    gatheringId = String(
      (parseBody(created) as { gathering: { gatheringId: string } }).gathering
        .gatheringId,
    );
  });

  function request(sub: string) {
    return handler(
      event({
        httpMethod: "POST",
        path: `/gatherings/${gatheringId}/participations`,
        sub,
      }),
    );
  }

  function approve(sub: string, participant: string) {
    return handler(
      event({
        httpMethod: "POST",
        path: `/gatherings/${gatheringId}/participations/${encodeURIComponent(participant)}/approve`,
        sub,
      }),
    );
  }

  function decline(sub: string, participant: string) {
    return handler(
      event({
        httpMethod: "POST",
        path: `/gatherings/${gatheringId}/participations/${encodeURIComponent(participant)}/decline`,
        sub,
      }),
    );
  }

  it("requires authentication to request a place", async () => {
    const result = await handler(
      event({
        httpMethod: "POST",
        path: `/gatherings/${gatheringId}/participations`,
      }),
    );
    expect(result.statusCode).toBe(401);
  });

  it("creates one pending request per participant and rejects duplicates", async () => {
    const first = await request("user-1");
    expect(first.statusCode).toBe(201);
    expect(parseBody(first)).toMatchObject({
      participation: { gatheringId, userId: "user-1", status: "PENDING" },
    });

    const duplicate = await request("user-1");
    expect(duplicate.statusCode).toBe(409);
    expect(parseBody(duplicate)).toMatchObject({
      error: { code: "DUPLICATE_REQUEST" },
    });
  });

  it("prevents the host from joining their own gathering", async () => {
    const result = await request("host-1");
    expect(result.statusCode).toBe(403);
  });

  it("returns 404 when requesting an unknown gathering", async () => {
    const result = await handler(
      event({
        httpMethod: "POST",
        path: "/gatherings/nope/participations",
        sub: "user-1",
      }),
    );
    expect(result.statusCode).toBe(404);
  });

  it("lets the host list requests but hides them from other users", async () => {
    await request("user-1");
    await request("user-2");

    const byHost = await handler(
      event({
        httpMethod: "GET",
        path: `/gatherings/${gatheringId}/participations`,
        sub: "host-1",
      }),
    );
    expect(byHost.statusCode).toBe(200);
    expect(
      (parseBody(byHost) as { participations: unknown[] }).participations,
    ).toHaveLength(2);

    const byOther = await handler(
      event({
        httpMethod: "GET",
        path: `/gatherings/${gatheringId}/participations`,
        sub: "user-1",
      }),
    );
    expect(byOther.statusCode).toBe(403);
  });

  it("shows each participant only their own requests", async () => {
    await request("user-1");
    await request("user-2");

    const mine = await handler(
      event({ httpMethod: "GET", path: "/my-participations", sub: "user-1" }),
    );
    expect(mine.statusCode).toBe(200);
    const body = parseBody(mine) as {
      participations: Array<{ userId: string }>;
    };
    expect(body.participations).toHaveLength(1);
    expect(body.participations[0].userId).toBe("user-1");

    const unauthenticated = await handler(
      event({ httpMethod: "GET", path: "/my-participations" }),
    );
    expect(unauthenticated.statusCode).toBe(401);
  });

  it("only the host can approve, and approval confirms attendance within capacity", async () => {
    await request("user-1");

    const byParticipant = await approve("user-1", "user-1");
    expect(byParticipant.statusCode).toBe(403);

    const byHost = await approve("host-1", "user-1");
    expect(byHost.statusCode).toBe(200);
    expect(parseBody(byHost)).toMatchObject({
      participation: { userId: "user-1", status: "APPROVED" },
    });
    expect(repository.gatherings.get(gatheringId)?.confirmedCount).toBe(1);

    const mine = await handler(
      event({ httpMethod: "GET", path: "/my-participations", sub: "user-1" }),
    );
    expect(parseBody(mine)).toMatchObject({
      participations: [{ status: "APPROVED" }],
    });
  });

  it("accepts a full participationId in the approve path", async () => {
    await request("user-1");
    const result = await approve("host-1", `${gatheringId}:user-1`);
    expect(result.statusCode).toBe(200);
  });

  it("prevents approving beyond capacity under concurrent approvals", async () => {
    await request("user-1");
    await request("user-2");

    const results = await Promise.all([
      approve("host-1", "user-1"),
      approve("host-1", "user-2"),
    ]);
    const statuses = results.map((r) => r.statusCode).sort();
    expect(statuses).toEqual([200, 409]);
    const rejected = results.find((r) => r.statusCode === 409);
    expect(parseBody(rejected as { body: string })).toMatchObject({
      error: { code: "GATHERING_FULL" },
    });
    expect(repository.gatherings.get(gatheringId)?.confirmedCount).toBe(1);
  });

  it("rejects approving a request twice or after decline", async () => {
    await request("user-1");
    expect((await approve("host-1", "user-1")).statusCode).toBe(200);
    expect((await approve("host-1", "user-1")).statusCode).toBe(409);

    await request("user-2");
    expect((await decline("host-1", "user-2")).statusCode).toBe(200);
    const afterDecline = await approve("host-1", "user-2");
    expect(afterDecline.statusCode).toBe(409);
    expect(parseBody(afterDecline)).toMatchObject({
      error: { code: "NOT_PENDING" },
    });
  });

  it("only the host can decline and declining a missing request 404s", async () => {
    await request("user-1");
    expect((await decline("user-1", "user-1")).statusCode).toBe(403);
    expect((await decline("host-1", "user-1")).statusCode).toBe(200);
    expect((await decline("host-1", "user-1")).statusCode).toBe(409);
    expect((await approve("host-1", "ghost")).statusCode).toBe(404);
  });

  it("prevents requests and approvals for cancelled gatherings", async () => {
    await request("user-1");
    const cancelled = await handler(
      event({
        httpMethod: "POST",
        path: `/gatherings/${gatheringId}/cancel`,
        sub: "host-1",
      }),
    );
    expect(cancelled.statusCode).toBe(200);

    const lateRequest = await request("user-2");
    expect(lateRequest.statusCode).toBe(409);
    expect(parseBody(lateRequest)).toMatchObject({
      error: { code: "GATHERING_NOT_OPEN" },
    });

    const lateApproval = await approve("host-1", "user-1");
    expect(lateApproval.statusCode).toBe(409);
    expect(parseBody(lateApproval)).toMatchObject({
      error: { code: "GATHERING_NOT_OPEN" },
    });
    expect(repository.gatherings.get(gatheringId)?.confirmedCount).toBe(0);
  });
});
