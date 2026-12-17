import {
  AdminCreateUserCommand,
  AdminDeleteUserCommand,
  AdminSetUserPasswordCommand,
  CognitoIdentityProviderClient,
  InitiateAuthCommand,
} from "@aws-sdk/client-cognito-identity-provider";
import { randomBytes, randomUUID } from "crypto";

const apiUrl = (process.env.API_URL ?? "").replace(/\/$/, "");
const userPoolId = process.env.USER_POOL_ID ?? "";
const userPoolClientId = process.env.USER_POOL_CLIENT_ID ?? "";
const cognitoEndpoint =
  process.env.AWS_ENDPOINT_URL_COGNITO_IDENTITY_PROVIDER ??
  process.env.AWS_ENDPOINT_URL ??
  undefined;
const region =
  process.env.AWS_REGION ??
  process.env.AWS_DEFAULT_REGION ??
  (cognitoEndpoint ? "us-east-1" : "");
const password =
  process.env.E2E_PASSWORD ??
  `HangoutE2e!${randomBytes(9).toString("base64url")}`;

if (!apiUrl || !userPoolId || !userPoolClientId || !region) {
  console.error(
    "Missing required environment variables: API_URL, USER_POOL_ID, USER_POOL_CLIENT_ID, AWS_REGION",
  );
  process.exit(1);
}

const useLocalDummyCredentials =
  cognitoEndpoint !== undefined &&
  /localhost|127\.0\.0\.1|host\.localstack\.internal|4566/.test(
    cognitoEndpoint,
  ) &&
  !process.env.AWS_ACCESS_KEY_ID;
const cognito = new CognitoIdentityProviderClient({
  region,
  ...(cognitoEndpoint ? { endpoint: cognitoEndpoint } : {}),
  ...(useLocalDummyCredentials
    ? { credentials: { accessKeyId: "test", secretAccessKey: "test" } }
    : {}),
});
const runId = randomUUID().slice(0, 8);
const city = `E2E-${runId}`;
const createdUsers: string[] = [];

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

async function request(
  path: string,
  init: { method?: string; token?: string; body?: unknown } = {},
): Promise<{ status: number; body: Record<string, any> }> {
  const response = await fetch(`${apiUrl}${path}`, {
    method: init.method ?? "GET",
    headers: {
      ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
      ...(init.body !== undefined
        ? { "content-type": "application/json" }
        : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  const text = await response.text();
  let body: Record<string, any> = {};
  try {
    body = text ? (JSON.parse(text) as Record<string, any>) : {};
  } catch {
    body = { raw: text };
  }
  return { status: response.status, body };
}

function expectStatus(
  actual: { status: number; body: Record<string, any> },
  expected: number,
  label: string,
): void {
  assert(
    actual.status === expected,
    `${label}: expected HTTP ${expected}, got ${actual.status} ${JSON.stringify(actual.body)}`,
  );
  console.log(`PASS ${label} (${actual.status})`);
}

async function createUser(
  label: string,
): Promise<{ email: string; token: string; sub: string }> {
  const email = `e2e-${runId}-${label}@example.com`;
  await cognito.send(
    new AdminCreateUserCommand({
      UserPoolId: userPoolId,
      Username: email,
      MessageAction: "SUPPRESS",
      UserAttributes: [
        { Name: "email", Value: email },
        { Name: "email_verified", Value: "true" },
      ],
    }),
  );
  createdUsers.push(email);
  await cognito.send(
    new AdminSetUserPasswordCommand({
      UserPoolId: userPoolId,
      Username: email,
      Password: password,
      Permanent: true,
    }),
  );
  const auth = await cognito.send(
    new InitiateAuthCommand({
      ClientId: userPoolClientId,
      AuthFlow: "USER_PASSWORD_AUTH",
      AuthParameters: { USERNAME: email, PASSWORD: password },
    }),
  );
  const token = auth.AuthenticationResult?.IdToken;
  assert(token, `No ID token returned for ${label}`);
  const payload = JSON.parse(
    Buffer.from(token.split(".")[1], "base64url").toString("utf8"),
  ) as { sub: string };
  return { email, token, sub: payload.sub };
}

async function main(): Promise<void> {
  try {
    const health = await request("/health");
    expectStatus(health, 200, "health endpoint is public");

    const unauthenticated = await request("/profile", {
      method: "POST",
      body: { displayName: "Nope", city },
    });
    expectStatus(
      unauthenticated,
      401,
      "unauthenticated profile creation is rejected",
    );

    const host = await createUser("host");
    const participant = await createUser("participant");
    const contender = await createUser("contender");

    expectStatus(
      await request("/profile", {
        method: "POST",
        token: host.token,
        body: { displayName: "E2E Host", city, interests: ["hosting"] },
      }),
      201,
      "host creates profile",
    );
    expectStatus(
      await request("/profile", {
        method: "POST",
        token: participant.token,
        body: { displayName: "E2E Participant", city, interests: ["joining"] },
      }),
      201,
      "participant creates profile",
    );
    expectStatus(
      await request("/profile", {
        method: "POST",
        token: contender.token,
        body: { displayName: "E2E Contender", city },
      }),
      201,
      "contender creates profile",
    );

    const startTime = new Date(
      Date.now() + 2 * 24 * 60 * 60 * 1000,
    ).toISOString();
    const gatheringResponse = await request("/gatherings", {
      method: "POST",
      token: host.token,
      body: {
        title: `E2E gathering ${runId}`,
        description: "Deployed end-to-end verification gathering",
        activityType: "e2e",
        venueName: "Public Venue",
        venueAddress: "1 Test Street",
        city,
        startTime,
        capacity: 1,
      },
    });
    expectStatus(gatheringResponse, 201, "host creates gathering");
    const gathering = gatheringResponse.body.gathering as Record<string, any>;
    assert(gathering.gatheringId, "gatheringId missing from response");
    assert(
      !("hostId" in gathering),
      "public gathering response must not expose hostId",
    );
    const gatheringId = String(gathering.gatheringId);

    const discovery = await request(
      `/gatherings?city=${encodeURIComponent(city)}`,
    );
    expectStatus(discovery, 200, "participant discovers gathering by city");
    const discovered = discovery.body.gatherings as Array<Record<string, any>>;
    assert(
      discovered.some((g) => g.gatheringId === gatheringId),
      "created gathering missing from discovery results",
    );
    assert(
      discovered.every((g) => !("hostId" in g)),
      "discovery results must not expose hostId",
    );

    expectStatus(
      await request(`/gatherings/${gatheringId}/participations`, {
        method: "POST",
        token: participant.token,
      }),
      201,
      "participant requests to join",
    );
    expectStatus(
      await request(`/gatherings/${gatheringId}/participations`, {
        method: "POST",
        token: participant.token,
      }),
      409,
      "duplicate join request is rejected",
    );
    expectStatus(
      await request(`/gatherings/${gatheringId}/participations`, {
        method: "POST",
        token: host.token,
      }),
      403,
      "host cannot join own gathering",
    );
    expectStatus(
      await request(`/gatherings/${gatheringId}/participations`, {
        method: "POST",
        token: contender.token,
      }),
      201,
      "contender requests to join",
    );

    const hostList = await request(
      `/gatherings/${gatheringId}/participations`,
      {
        token: host.token,
      },
    );
    expectStatus(hostList, 200, "host lists participation requests");
    const participations = hostList.body.participations as Array<
      Record<string, any>
    >;
    assert(
      participations.length === 2,
      `expected 2 requests, got ${participations.length}`,
    );
    const participantRequest = participations.find(
      (p) => p.userId === participant.sub,
    );
    const contenderRequest = participations.find(
      (p) => p.userId === contender.sub,
    );
    assert(
      participantRequest?.participationId,
      "participant request missing participationId",
    );
    assert(
      contenderRequest?.participationId,
      "contender request missing participationId",
    );

    expectStatus(
      await request(
        `/gatherings/${gatheringId}/participations/${encodeURIComponent(String(participantRequest.participationId))}/approve`,
        { method: "POST", token: participant.token },
      ),
      403,
      "non-host approval is rejected",
    );
    expectStatus(
      await request(
        `/gatherings/${gatheringId}/participations/${encodeURIComponent(String(participantRequest.participationId))}/approve`,
        { method: "POST", token: host.token },
      ),
      200,
      "host approves participant",
    );
    expectStatus(
      await request(
        `/gatherings/${gatheringId}/participations/${encodeURIComponent(String(contenderRequest.participationId))}/approve`,
        { method: "POST", token: host.token },
      ),
      409,
      "approval beyond capacity is rejected",
    );

    const mine = await request("/my-participations", {
      token: participant.token,
    });
    expectStatus(mine, 200, "participant lists own participations");
    const mineList = mine.body.participations as Array<Record<string, any>>;
    assert(
      mineList.some(
        (p) => p.gatheringId === gatheringId && p.status === "APPROVED",
      ),
      "participant should see confirmed attendance",
    );
    console.log("PASS participant sees APPROVED attendance");

    expectStatus(
      await request(`/gatherings/${gatheringId}/cancel`, {
        method: "POST",
        token: participant.token,
      }),
      403,
      "non-host cancellation is rejected",
    );
    expectStatus(
      await request(`/gatherings/${gatheringId}/cancel`, {
        method: "POST",
        token: host.token,
      }),
      200,
      "host cancels gathering",
    );

    console.log("Deployed end-to-end verification passed");
  } finally {
    for (const email of createdUsers) {
      try {
        await cognito.send(
          new AdminDeleteUserCommand({
            UserPoolId: userPoolId,
            Username: email,
          }),
        );
      } catch (err) {
        console.error(
          `Cleanup failed for ${email}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }
  }
}

main().catch((err) => {
  const cause = (err as { cause?: unknown }).cause;
  console.error(err instanceof Error ? err.message : String(err));
  if (cause) {
    console.error(
      "cause:",
      cause instanceof Error
        ? `${cause.name}: ${cause.message}`
        : String(cause),
    );
  }
  process.exit(1);
});
