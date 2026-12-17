import { beforeEach, describe, expect, it } from "vitest";
import { createHandler } from "../src/app";
import { FakeRepository } from "./fake-repository";
import { event, parseBody } from "./helpers";

describe("profiles", () => {
  let repository: FakeRepository;
  let handler: ReturnType<typeof createHandler>;

  beforeEach(() => {
    repository = new FakeRepository();
    handler = createHandler(repository);
  });

  it("rejects unauthenticated profile access", async () => {
    const result = await handler(
      event({
        httpMethod: "GET",
        path: "/profile",
      }),
    );
    expect(result.statusCode).toBe(401);
    expect(parseBody(result)).toMatchObject({
      error: { code: "UNAUTHORIZED" },
    });
  });

  it("creates a profile owned by the token subject", async () => {
    const result = await handler(
      event({
        httpMethod: "POST",
        path: "/profile",
        sub: "user-1",
        body: JSON.stringify({
          displayName: "Ada",
          city: "London",
          interests: ["hiking"],
        }),
      }),
    );
    expect(result.statusCode).toBe(201);
    expect(parseBody(result)).toMatchObject({
      profile: {
        userId: "user-1",
        displayName: "Ada",
        city: "London",
        interests: ["hiking"],
      },
    });
    expect(repository.profiles.get("user-1")?.userId).toBe("user-1");
  });

  it("rejects a client-supplied userId and invalid fields", async () => {
    const withUserId = await handler(
      event({
        httpMethod: "POST",
        path: "/profile",
        sub: "user-1",
        body: JSON.stringify({
          userId: "someone-else",
          displayName: "Ada",
          city: "London",
        }),
      }),
    );
    expect(withUserId.statusCode).toBe(400);

    const invalid = await handler(
      event({
        httpMethod: "POST",
        path: "/profile",
        sub: "user-1",
        body: JSON.stringify({ displayName: "", city: "London" }),
      }),
    );
    expect(invalid.statusCode).toBe(400);
    expect(parseBody(invalid)).toMatchObject({
      error: { code: "VALIDATION_ERROR" },
    });
  });

  it("rejects duplicate profile creation", async () => {
    const body = JSON.stringify({ displayName: "Ada", city: "London" });
    const first = await handler(
      event({ httpMethod: "POST", path: "/profile", sub: "user-1", body }),
    );
    const second = await handler(
      event({ httpMethod: "POST", path: "/profile", sub: "user-1", body }),
    );
    expect(first.statusCode).toBe(201);
    expect(second.statusCode).toBe(409);
  });

  it("returns 404 for a missing profile and allows only own retrieval", async () => {
    const missing = await handler(
      event({ httpMethod: "GET", path: "/profile", sub: "ghost" }),
    );
    expect(missing.statusCode).toBe(404);

    await handler(
      event({
        httpMethod: "POST",
        path: "/profile",
        sub: "user-1",
        body: JSON.stringify({ displayName: "Ada", city: "London" }),
      }),
    );
    const own = await handler(
      event({ httpMethod: "GET", path: "/profile", sub: "user-1" }),
    );
    expect(own.statusCode).toBe(200);
    const other = await handler(
      event({ httpMethod: "GET", path: "/profile", sub: "user-2" }),
    );
    expect(other.statusCode).toBe(404);
  });

  it("updates only the authenticated user's profile", async () => {
    await handler(
      event({
        httpMethod: "POST",
        path: "/profile",
        sub: "user-1",
        body: JSON.stringify({ displayName: "Ada", city: "London" }),
      }),
    );
    const updated = await handler(
      event({
        httpMethod: "PATCH",
        path: "/profile",
        sub: "user-1",
        body: JSON.stringify({ city: "Paris", interests: ["art"] }),
      }),
    );
    expect(updated.statusCode).toBe(200);
    expect(parseBody(updated)).toMatchObject({
      profile: { userId: "user-1", city: "Paris", interests: ["art"] },
    });

    const missingUpdate = await handler(
      event({
        httpMethod: "PATCH",
        path: "/profile",
        sub: "ghost",
        body: JSON.stringify({ city: "Paris" }),
      }),
    );
    expect(missingUpdate.statusCode).toBe(404);
  });

  it("rejects invalid JSON and empty updates", async () => {
    const badJson = await handler(
      event({
        httpMethod: "POST",
        path: "/profile",
        sub: "user-1",
        body: "{not-json",
      }),
    );
    expect(badJson.statusCode).toBe(400);
    expect(parseBody(badJson)).toMatchObject({
      error: { code: "INVALID_JSON" },
    });

    await handler(
      event({
        httpMethod: "POST",
        path: "/profile",
        sub: "user-1",
        body: JSON.stringify({ displayName: "Ada", city: "London" }),
      }),
    );
    const empty = await handler(
      event({
        httpMethod: "PATCH",
        path: "/profile",
        sub: "user-1",
        body: JSON.stringify({}),
      }),
    );
    expect(empty.statusCode).toBe(400);
  });
});
