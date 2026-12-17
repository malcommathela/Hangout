import { APIGatewayProxyEvent } from "aws-lambda";
import { describe, expect, it } from "vitest";
import { createHandler } from "../src/app";
import { FakeRepository } from "./fake-repository";
import { parseBody } from "./helpers";

function payloadV2Event(partial: {
  method: string;
  rawPath: string;
  sub?: string;
  body?: string;
  queryStringParameters?: Record<string, string>;
}): APIGatewayProxyEvent {
  return {
    version: "2.0",
    routeKey: "$default",
    rawPath: partial.rawPath,
    rawQueryString: "",
    headers: {},
    queryStringParameters: partial.queryStringParameters ?? {},
    requestContext: {
      accountId: "000000000000",
      apiId: "api",
      http: {
        method: partial.method,
        path: partial.rawPath,
        protocol: "HTTP/1.1",
        sourceIp: "127.0.0.1",
        userAgent: "test",
      },
      ...(partial.sub
        ? {
            authorizer: { jwt: { claims: { sub: partial.sub }, scopes: null } },
          }
        : {}),
    },
    body: partial.body ?? "",
    isBase64Encoded: false,
  } as unknown as APIGatewayProxyEvent;
}

describe("payload format 2.0 events", () => {
  it("routes health via requestContext.http and rawPath", async () => {
    const handler = createHandler(new FakeRepository());
    const result = await handler(
      payloadV2Event({ method: "GET", rawPath: "/health" }),
    );
    expect(result.statusCode).toBe(200);
    expect(parseBody(result)).toEqual({ status: "ok" });
  });

  it("derives the user id from jwt claims and creates a profile", async () => {
    const repository = new FakeRepository();
    const handler = createHandler(repository);
    const result = await handler(
      payloadV2Event({
        method: "POST",
        rawPath: "/profile",
        sub: "user-v2",
        body: JSON.stringify({ displayName: "Vera", city: "Oslo" }),
      }),
    );
    expect(result.statusCode).toBe(201);
    expect(parseBody(result)).toMatchObject({
      profile: { userId: "user-v2", city: "Oslo" },
    });
    expect(repository.profiles.get("user-v2")?.displayName).toBe("Vera");
  });

  it("rejects payload v2 requests without jwt claims on protected routes", async () => {
    const handler = createHandler(new FakeRepository());
    const result = await handler(
      payloadV2Event({ method: "GET", rawPath: "/profile" }),
    );
    expect(result.statusCode).toBe(401);
  });
});
