import { config } from "./config";
import { ApiErrorBody, Gathering, Participation, UserProfile } from "./types";

export class ApiError extends Error {
  status: number;
  code: string;
  details?: Array<{ path: string; message: string }>;

  constructor(status: number, body: ApiErrorBody) {
    super(body.error.message);
    this.status = status;
    this.code = body.error.code;
    this.details = body.error.details;
  }
}

async function request<T>(path: string, init: { method?: string; token?: string | null; body?: unknown } = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${config.apiUrl}${path}`, {
      method: init.method ?? "GET",
      headers: {
        ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
        ...(init.body !== undefined ? { "content-type": "application/json" } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new ApiError(0, {
      error: { code: "NETWORK_ERROR", message: "Could not reach the Holiday Hangout API. Is LocalStack running?" },
    });
  }
  const data = (await response.json().catch(() => ({}))) as unknown;
  if (!response.ok) {
    throw new ApiError(response.status, data as ApiErrorBody);
  }
  return data as T;
}

export interface DiscoveryParams {
  city?: string;
  activityType?: string;
  from?: string;
  limit?: number;
  cursor?: string;
}

export function listGatherings(params: DiscoveryParams = {}): Promise<{ gatherings: Gathering[]; nextCursor?: string }> {
  const query = new URLSearchParams();
  if (params.city) query.set("city", params.city);
  if (params.activityType) query.set("activityType", params.activityType);
  if (params.from) query.set("from", params.from);
  query.set("limit", String(params.limit ?? 50));
  if (params.cursor) query.set("cursor", params.cursor);
  return request(`/gatherings?${query.toString()}`);
}

export function getGathering(gatheringId: string): Promise<{ gathering: Gathering }> {
  return request(`/gatherings/${encodeURIComponent(gatheringId)}`);
}

export function createGathering(
  token: string,
  body: {
    title: string;
    description: string;
    activityType: string;
    venueName: string;
    venueAddress: string;
    city: string;
    longitude?: number;
    latitude?: number;
    startTime: string;
    capacity: number;
    imageAssetId?: string;
  },
): Promise<{ gathering: Gathering }> {
  return request("/gatherings", { method: "POST", token, body });
}

export function cancelGathering(token: string, gatheringId: string): Promise<{ gathering: Gathering }> {
  return request(`/gatherings/${encodeURIComponent(gatheringId)}/cancel`, { method: "POST", token });
}

export function getProfile(token: string): Promise<{ profile: UserProfile }> {
  return request("/profile", { token });
}

export function createProfile(
  token: string,
  body: { displayName: string; city: string; interests?: string[] },
): Promise<{ profile: UserProfile }> {
  return request("/profile", { method: "POST", token, body });
}

export function updateProfile(
  token: string,
  body: { displayName?: string; city?: string; interests?: string[] },
): Promise<{ profile: UserProfile }> {
  return request("/profile", { method: "PATCH", token, body });
}

export function requestParticipation(token: string, gatheringId: string): Promise<{ participation: Participation }> {
  return request(`/gatherings/${encodeURIComponent(gatheringId)}/participations`, { method: "POST", token });
}

export function listMyParticipations(token: string): Promise<{ participations: Participation[] }> {
  return request("/my-participations", { token });
}

export function listGatheringParticipations(token: string, gatheringId: string): Promise<{ participations: Participation[] }> {
  return request(`/gatherings/${encodeURIComponent(gatheringId)}/participations`, { token });
}

export function approveParticipation(
  token: string,
  gatheringId: string,
  participationId: string,
): Promise<{ participation: Participation }> {
  return request(
    `/gatherings/${encodeURIComponent(gatheringId)}/participations/${encodeURIComponent(participationId)}/approve`,
    { method: "POST", token },
  );
}

export function declineParticipation(
  token: string,
  gatheringId: string,
  participationId: string,
): Promise<{ participation: Participation }> {
  return request(
    `/gatherings/${encodeURIComponent(gatheringId)}/participations/${encodeURIComponent(participationId)}/decline`,
    { method: "POST", token },
  );
}
