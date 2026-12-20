import {
  AdminCreateUserCommand,
  AdminSetUserPasswordCommand,
  CognitoIdentityProviderClient,
  InitiateAuthCommand,
} from "@aws-sdk/client-cognito-identity-provider";
import { existsSync, readFileSync, rmSync, writeFileSync } from "fs";
import { join } from "path";
import {
  isDuplicateSeedGathering,
  londonIso,
  SEED_GATHERINGS,
  SEED_HOSTS,
  SEED_PARTICIPANT,
  SEEDED_REQUESTS,
} from "./seed-data";

const apiUrl = (process.env.API_URL ?? "").replace(/\/$/, "");
const userPoolId = process.env.USER_POOL_ID ?? "";
const userPoolClientId = process.env.USER_POOL_CLIENT_ID ?? "";
const region = process.env.AWS_REGION ?? "us-east-1";
const endpoint = process.env.AWS_ENDPOINT_URL ?? "http://localhost:4566";
const password = process.env.SEED_PASSWORD ?? "Hangout1!";
const clearMode = process.argv.includes("--clear") || process.argv.includes("--reset");
const statePath = join(process.cwd(), ".seed-state.json");

interface SeedState {
  gatherings: Array<{ gatheringId: string; title: string; hostEmail: string }>;
  users: string[];
}

const isLocalTarget =
  /localhost|127\.0\.0\.1|localstack/.test(apiUrl) && /localhost|127\.0\.0\.1|4566/.test(endpoint);

if (!apiUrl || !userPoolId || !userPoolClientId) {
  console.error("Missing required environment variables: API_URL, USER_POOL_ID, USER_POOL_CLIENT_ID");
  process.exit(1);
}
if (!isLocalTarget) {
  console.error("Refusing to seed: this script only targets a local LocalStack endpoint (localhost / .localstack.cloud).");
  process.exit(1);
}

const cognito = new CognitoIdentityProviderClient({
  region,
  endpoint,
  credentials: { accessKeyId: "test", secretAccessKey: "test" },
});

async function apiRequest<T>(
  path: string,
  init: { method?: string; token?: string; body?: unknown } = {},
): Promise<{ status: number; body: T }> {
  const response = await fetch(`${apiUrl}${path}`, {
    method: init.method ?? "GET",
    headers: {
      ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
      ...(init.body !== undefined ? { "content-type": "application/json" } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return { status: response.status, body: (await response.json().catch(() => ({}))) as T };
}

interface GatheringResponse {
  gathering: { gatheringId: string; title: string };
}

interface GatheringsListResponse {
  gatherings: Array<{
    gatheringId: string;
    title: string;
    venueName: string;
    activityType: string;
  }>;
  nextCursor?: string;
}

async function ensureUser(host: { email: string; displayName: string; city: string; interests: string[] }): Promise<string> {
  try {
    await cognito.send(
      new AdminCreateUserCommand({
        UserPoolId: userPoolId,
        Username: host.email,
        MessageAction: "SUPPRESS",
        UserAttributes: [
          { Name: "email", Value: host.email },
          { Name: "email_verified", Value: "true" },
        ],
      }),
    );
  } catch (err) {
    if ((err as { name?: string }).name !== "UsernameExistsException") throw err;
  }
  await cognito.send(
    new AdminSetUserPasswordCommand({
      UserPoolId: userPoolId,
      Username: host.email,
      Password: password,
      Permanent: true,
    }),
  );
  const auth = await cognito.send(
    new InitiateAuthCommand({
      ClientId: userPoolClientId,
      AuthFlow: "USER_PASSWORD_AUTH",
      AuthParameters: { USERNAME: host.email, PASSWORD: password },
    }),
  );
  const token = auth.AuthenticationResult?.IdToken ?? auth.AuthenticationResult?.AccessToken;
  if (!token) throw new Error(`No token returned for ${host.email}`);
  const profile = await apiRequest("/profile", { token });
  if (profile.status === 404) {
    const created = await apiRequest("/profile", {
      method: "POST",
      token,
      body: { displayName: host.displayName, city: host.city, interests: host.interests },
    });
    if (created.status !== 201) throw new Error(`Profile creation failed for ${host.email}: ${JSON.stringify(created.body)}`);
  }
  return token;
}

async function listAllGatherings(): Promise<GatheringsListResponse["gatherings"]> {
  const gatherings: GatheringsListResponse["gatherings"] = [];
  let cursor: string | undefined;
  do {
    const query = new URLSearchParams({ limit: "50" });
    if (cursor) query.set("cursor", cursor);
    const result = await apiRequest<GatheringsListResponse>(`/gatherings?${query.toString()}`);
    gatherings.push(...(result.body.gatherings ?? []));
    cursor = result.body.nextCursor;
  } while (cursor);
  return gatherings;
}

function readState(): SeedState {
  if (!existsSync(statePath)) return { gatherings: [], users: [] };
  return JSON.parse(readFileSync(statePath, "utf8")) as SeedState;
}

async function clearSeedData(): Promise<void> {
  const state = readState();
  if (state.gatherings.length === 0) {
    console.log("No seed state found — nothing to clear. User-created records were not touched.");
    return;
  }
  const tokens = new Map<string, string>();
  for (const email of state.users) {
    const host = [...SEED_HOSTS, SEED_PARTICIPANT].find((h) => h.email === email);
    if (host) tokens.set(email, await ensureUser(host));
  }
  for (const gathering of state.gatherings) {
    const token = tokens.get(gathering.hostEmail);
    if (!token) continue;
    const result = await apiRequest(`/gatherings/${encodeURIComponent(gathering.gatheringId)}/cancel`, {
      method: "POST",
      token,
    });
    console.log(`${result.status === 200 ? "Cancelled" : "Skip"} seed gathering: ${gathering.title} (${result.status})`);
  }
  rmSync(statePath, { force: true });
  console.log("Seed gatherings cancelled. Demo users are left in place (delete them in Cognito to remove); user-created gatherings were preserved.");
}

async function seed(): Promise<void> {
  const hosts = [...SEED_HOSTS, SEED_PARTICIPANT];
  const tokens = new Map<string, string>();
  for (const host of hosts) {
    tokens.set(host.email, await ensureUser(host));
    console.log(`Ready host: ${host.email}`);
  }

  const existingGatherings = await listAllGatherings();
  const state: SeedState = readState();
  const knownByTitle = new Map(state.gatherings.map((g) => [g.title, g]));
  let created = 0;
  let skipped = 0;

  for (const gathering of SEED_GATHERINGS) {
    if (
      knownByTitle.has(gathering.title) ||
      isDuplicateSeedGathering(gathering, existingGatherings)
    ) {
      skipped += 1;
      console.log(`Skip existing: ${gathering.title}`);
      continue;
    }
    const token = tokens.get(gathering.hostEmail);
    if (!token) throw new Error(`Missing token for host ${gathering.hostEmail}`);
    const result = await apiRequest<GatheringResponse>("/gatherings", {
      method: "POST",
      token,
      body: {
        title: gathering.title,
        description: gathering.description,
        activityType: gathering.activityType,
        venueName: gathering.venueName,
        venueAddress: gathering.venueAddress,
        city: "London",
        longitude: gathering.longitude,
        latitude: gathering.latitude,
        startTime: londonIso(gathering.daysAhead, gathering.time),
        capacity: gathering.capacity,
        imageAssetId: gathering.imageAssetId,
      },
    });
    if (result.status !== 201) {
      throw new Error(`Creating "${gathering.title}" failed (${result.status}): ${JSON.stringify(result.body)}`);
    }
    created += 1;
    existingGatherings.push({
      gatheringId: result.body.gathering.gatheringId,
      title: gathering.title,
      venueName: gathering.venueName,
      activityType: gathering.activityType,
    });
    state.gatherings.push({
      gatheringId: result.body.gathering.gatheringId,
      title: gathering.title,
      hostEmail: gathering.hostEmail,
    });
    console.log(`Created: ${gathering.title}`);
  }

  const participantToken = tokens.get(SEED_PARTICIPANT.email);
  if (!participantToken) throw new Error("Missing participant token");
  const gatheringByTitle = new Map(state.gatherings.map((g) => [g.title, g]));
  for (const seeded of SEEDED_REQUESTS) {
    const entry = gatheringByTitle.get(seeded.gatheringTitle);
    if (!entry) continue;
    const request = await apiRequest(`/gatherings/${encodeURIComponent(entry.gatheringId)}/participations`, {
      method: "POST",
      token: participantToken,
    });
    if (request.status === 409) {
      console.log(`Participation already exists: ${seeded.gatheringTitle}`);
      continue;
    }
    if (request.status !== 201) {
      throw new Error(`Participation for "${seeded.gatheringTitle}" failed (${request.status}): ${JSON.stringify(request.body)}`);
    }
    console.log(`Requested to join: ${seeded.gatheringTitle}`);
    if (seeded.action === "request-and-approve") {
      const hostToken = tokens.get(entry.hostEmail);
      if (!hostToken) continue;
      const list = await apiRequest<{ participations: Array<{ participationId: string; userId: string; status: string }> }>(
        `/gatherings/${encodeURIComponent(entry.gatheringId)}/participations`,
        { token: hostToken },
      );
      const mine = (list.body.participations ?? []).find((p) => p.status === "PENDING");
      if (mine) {
        const approval = await apiRequest(
          `/gatherings/${encodeURIComponent(entry.gatheringId)}/participations/${encodeURIComponent(mine.participationId)}/approve`,
          { method: "POST", token: hostToken },
        );
        console.log(`Approved seeded participation (${approval.status}): ${seeded.gatheringTitle}`);
      }
    }
  }

  state.users = hosts.map((h) => h.email);
  writeFileSync(statePath, JSON.stringify(state, null, 2));
  console.log(`Seed complete: ${created} created, ${skipped} skipped (already present). State written to .seed-state.json`);
}

async function main(): Promise<void> {
  if (clearMode) {
    await clearSeedData();
  } else {
    await seed();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
