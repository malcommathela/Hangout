import { describe, expect, it } from "vitest";
import { createHandler } from "../src/app";
import { FakeRepository } from "./fake-repository";
import { event, parseBody } from "./helpers";

describe("health", () => {
  it("returns ok without authentication", async () => {
    const handler = createHandler(new FakeRepository());
    const result = await handler(event({ httpMethod: "GET", path: "/health" }));
    expect(result.statusCode).toBe(200);
    expect(parseBody(result)).toEqual({ status: "ok" });
  });

  it("returns 404 for unknown routes", async () => {
    const handler = createHandler(new FakeRepository());
    const result = await handler(event({ httpMethod: "GET", path: "/nope" }));
    expect(result.statusCode).toBe(404);
  });
});
