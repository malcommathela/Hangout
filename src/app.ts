import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { randomUUID } from "crypto";
import { z, ZodError } from "zod";
import { Repository } from "./repository";
import { Gathering } from "./types";
import {
  createGatheringSchema,
  createProfileSchema,
  discoveryQuerySchema,
  updateProfileSchema,
} from "./validation";

function respond(statusCode: number, body: unknown): APIGatewayProxyResult {
  return {
    statusCode,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  };
}

function errorResponse(
  statusCode: number,
  code: string,
  message: string,
  details?: unknown,
): APIGatewayProxyResult {
  return respond(statusCode, {
    error: { code, message, ...(details !== undefined ? { details } : {}) },
  });
}

function getUserId(event: APIGatewayProxyEvent): string | null {
  const authorizer = event.requestContext?.authorizer as
    | {
        claims?: Record<string, unknown>;
        jwt?: { claims?: Record<string, unknown> };
      }
    | undefined;
  const sub = authorizer?.claims?.sub ?? authorizer?.jwt?.claims?.sub;
  return typeof sub === "string" && sub.length > 0 ? sub : null;
}

type ParseResult<T> =
  { ok: true; value: T } | { ok: false; response: APIGatewayProxyResult };

function parseBody<T>(
  event: APIGatewayProxyEvent,
  schema: z.ZodType<T>,
): ParseResult<T> {
  if (!event.body) {
    return {
      ok: false,
      response: errorResponse(
        400,
        "VALIDATION_ERROR",
        "Request body is required",
      ),
    };
  }
  let raw: unknown;
  try {
    raw = JSON.parse(event.body);
  } catch {
    return {
      ok: false,
      response: errorResponse(
        400,
        "INVALID_JSON",
        "Request body must be valid JSON",
      ),
    };
  }
  try {
    return { ok: true, value: schema.parse(raw) };
  } catch (err) {
    if (err instanceof ZodError) {
      return {
        ok: false,
        response: errorResponse(
          400,
          "VALIDATION_ERROR",
          "Request validation failed",
          err.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        ),
      };
    }
    throw err;
  }
}

function unauthorized(): APIGatewayProxyResult {
  return errorResponse(401, "UNAUTHORIZED", "Authentication required");
}

function publicGathering(gathering: Gathering) {
  return {
    gatheringId: gathering.gatheringId,
    title: gathering.title,
    description: gathering.description,
    activityType: gathering.activityType,
    venueName: gathering.venueName,
    venueAddress: gathering.venueAddress,
    city: gathering.city,
    ...(gathering.longitude !== undefined && gathering.latitude !== undefined
      ? { longitude: gathering.longitude, latitude: gathering.latitude }
      : {}),
    startTime: gathering.startTime,
    capacity: gathering.capacity,
    ...(gathering.imageAssetId ? { imageAssetId: gathering.imageAssetId } : {}),
    confirmedCount: gathering.confirmedCount,
    status: gathering.status,
    createdAt: gathering.createdAt,
    updatedAt: gathering.updatedAt,
  };
}

function parseQuery<T>(
  values: Record<string, string | undefined>,
  schema: z.ZodType<T>,
): ParseResult<T> {
  try {
    return { ok: true, value: schema.parse(values) };
  } catch (err) {
    if (err instanceof ZodError) {
      return {
        ok: false,
        response: errorResponse(
          400,
          "VALIDATION_ERROR",
          "Request validation failed",
          err.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        ),
      };
    }
    throw err;
  }
}

function forbidden(): APIGatewayProxyResult {
  return errorResponse(
    403,
    "FORBIDDEN",
    "You do not have permission to perform this action",
  );
}

export function createHandler(repository: Repository) {
  return async (
    event: APIGatewayProxyEvent,
  ): Promise<APIGatewayProxyResult> => {
    try {
      const httpContext = (
        event.requestContext as unknown as {
          http?: { method?: string; path?: string };
        }
      )?.http;
      const rawPath = (event as unknown as { rawPath?: string }).rawPath;
      const method = event.httpMethod ?? httpContext?.method ?? "";
      const path = event.path || rawPath || httpContext?.path || "/";

      if (method === "GET" && path === "/health") {
        return respond(200, { status: "ok" });
      }

      if (
        path === "/profile" &&
        (method === "POST" ||
          method === "GET" ||
          method === "PATCH" ||
          method === "PUT")
      ) {
        const userId = getUserId(event);
        if (!userId) return unauthorized();
        const now = new Date().toISOString();

        if (method === "POST") {
          const parsed = parseBody(event, createProfileSchema);
          if (!parsed.ok) return parsed.response;
          const profile = {
            userId,
            displayName: parsed.value.displayName,
            city: parsed.value.city,
            interests: parsed.value.interests ?? [],
            createdAt: now,
            updatedAt: now,
          };
          const created = await repository.createProfile(profile);
          if (!created) {
            return errorResponse(
              409,
              "PROFILE_EXISTS",
              "Profile already exists",
            );
          }
          return respond(201, { profile });
        }

        if (method === "GET") {
          const profile = await repository.getProfile(userId);
          if (!profile) {
            return errorResponse(404, "PROFILE_NOT_FOUND", "Profile not found");
          }
          return respond(200, { profile });
        }

        const parsed = parseBody(event, updateProfileSchema);
        if (!parsed.ok) return parsed.response;
        const profile = await repository.updateProfile(userId, {
          ...parsed.value,
          updatedAt: now,
        });
        if (!profile) {
          return errorResponse(404, "PROFILE_NOT_FOUND", "Profile not found");
        }
        return respond(200, { profile });
      }

      const segments = path.split("/").filter(Boolean).map(decodeURIComponent);

      if (
        segments.length === 1 &&
        segments[0] === "gatherings" &&
        method === "POST"
      ) {
        const userId = getUserId(event);
        if (!userId) return unauthorized();
        const parsed = parseBody(event, createGatheringSchema);
        if (!parsed.ok) return parsed.response;
        const now = new Date();
        if (new Date(parsed.value.startTime) <= now) {
          return errorResponse(
            400,
            "VALIDATION_ERROR",
            "Request validation failed",
            [{ path: "startTime", message: "startTime must be in the future" }],
          );
        }
        const nowIso = now.toISOString();
        const gathering: Gathering = {
          gatheringId: randomUUID(),
          hostId: userId,
          ...parsed.value,
          confirmedCount: 0,
          status: "OPEN",
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        await repository.createGathering(gathering);
        return respond(201, { gathering: publicGathering(gathering) });
      }

      if (
        segments.length === 1 &&
        segments[0] === "gatherings" &&
        method === "GET"
      ) {
        const parsed = parseQuery(
          event.queryStringParameters ?? {},
          discoveryQuerySchema,
        );
        if (!parsed.ok) return parsed.response;
        const result = await repository.listOpenGatherings({
          city: parsed.value.city,
          activityType: parsed.value.activityType,
          from: parsed.value.from,
          limit: parsed.value.limit ?? 20,
          cursor: parsed.value.cursor,
        });
        return respond(200, {
          gatherings: result.items.map(publicGathering),
          ...(result.nextCursor ? { nextCursor: result.nextCursor } : {}),
        });
      }

      if (
        segments.length === 2 &&
        segments[0] === "gatherings" &&
        method === "GET"
      ) {
        const gathering = await repository.getGathering(segments[1]);
        if (!gathering) {
          return errorResponse(
            404,
            "GATHERING_NOT_FOUND",
            "Gathering not found",
          );
        }
        return respond(200, { gathering: publicGathering(gathering) });
      }

      if (
        segments.length === 3 &&
        segments[0] === "gatherings" &&
        segments[2] === "cancel" &&
        method === "POST"
      ) {
        const userId = getUserId(event);
        if (!userId) return unauthorized();
        const gatheringId = segments[1];
        const gathering = await repository.getGathering(gatheringId);
        if (!gathering) {
          return errorResponse(
            404,
            "GATHERING_NOT_FOUND",
            "Gathering not found",
          );
        }
        if (gathering.hostId !== userId) return forbidden();
        const result = await repository.cancelGathering(
          gatheringId,
          new Date().toISOString(),
        );
        if (result === "NOT_FOUND") {
          return errorResponse(
            404,
            "GATHERING_NOT_FOUND",
            "Gathering not found",
          );
        }
        if (result === "ALREADY_CANCELLED") {
          return errorResponse(
            409,
            "ALREADY_CANCELLED",
            "Gathering is already cancelled",
          );
        }
        const updated = await repository.getGathering(gatheringId);
        return respond(200, {
          gathering: publicGathering(updated ?? gathering),
        });
      }

      if (
        segments.length === 3 &&
        segments[0] === "gatherings" &&
        segments[2] === "participations" &&
        method === "POST"
      ) {
        const userId = getUserId(event);
        if (!userId) return unauthorized();
        const gatheringId = segments[1];
        const gathering = await repository.getGathering(gatheringId);
        if (!gathering) {
          return errorResponse(
            404,
            "GATHERING_NOT_FOUND",
            "Gathering not found",
          );
        }
        if (gathering.hostId === userId) {
          return errorResponse(
            403,
            "FORBIDDEN",
            "Hosts cannot request to join their own gathering",
          );
        }
        if (
          gathering.status !== "OPEN" ||
          new Date(gathering.startTime) <= new Date()
        ) {
          return errorResponse(
            409,
            "GATHERING_NOT_OPEN",
            "Gathering is not open for requests",
          );
        }
        const now = new Date().toISOString();
        const participation = {
          participationId: `${gatheringId}:${userId}`,
          gatheringId,
          userId,
          status: "PENDING" as const,
          createdAt: now,
          updatedAt: now,
        };
        const created = await repository.createParticipation(participation);
        if (!created) {
          return errorResponse(
            409,
            "DUPLICATE_REQUEST",
            "A participation request already exists for this gathering",
          );
        }
        return respond(201, { participation });
      }

      if (
        segments.length === 3 &&
        segments[0] === "gatherings" &&
        segments[2] === "participations" &&
        method === "GET"
      ) {
        const userId = getUserId(event);
        if (!userId) return unauthorized();
        const gatheringId = segments[1];
        const gathering = await repository.getGathering(gatheringId);
        if (!gathering) {
          return errorResponse(
            404,
            "GATHERING_NOT_FOUND",
            "Gathering not found",
          );
        }
        if (gathering.hostId !== userId) return forbidden();
        const participations =
          await repository.listParticipationsForGathering(gatheringId);
        return respond(200, { participations });
      }

      if (
        segments.length === 1 &&
        segments[0] === "my-participations" &&
        method === "GET"
      ) {
        const userId = getUserId(event);
        if (!userId) return unauthorized();
        const participations =
          await repository.listParticipationsForUser(userId);
        return respond(200, { participations });
      }

      if (
        segments.length === 5 &&
        segments[0] === "gatherings" &&
        segments[2] === "participations" &&
        (segments[4] === "approve" || segments[4] === "decline") &&
        method === "POST"
      ) {
        const userId = getUserId(event);
        if (!userId) return unauthorized();
        const gatheringId = segments[1];
        const rawParticipant = segments[3];
        const participantId = rawParticipant.startsWith(`${gatheringId}:`)
          ? rawParticipant.slice(gatheringId.length + 1)
          : rawParticipant.includes(":")
            ? rawParticipant.slice(rawParticipant.lastIndexOf(":") + 1)
            : rawParticipant;
        const gathering = await repository.getGathering(gatheringId);
        if (!gathering) {
          return errorResponse(
            404,
            "GATHERING_NOT_FOUND",
            "Gathering not found",
          );
        }
        if (gathering.hostId !== userId) return forbidden();
        const now = new Date().toISOString();

        if (segments[4] === "approve") {
          const result = await repository.approveParticipation(
            gatheringId,
            participantId,
            now,
          );
          if (result === "NOT_FOUND") {
            return errorResponse(
              404,
              "PARTICIPATION_NOT_FOUND",
              "Participation request not found",
            );
          }
          if (result === "NOT_PENDING") {
            return errorResponse(
              409,
              "NOT_PENDING",
              "Participation request is not pending",
            );
          }
          if (result === "FULL") {
            return errorResponse(
              409,
              "GATHERING_FULL",
              "Gathering is at capacity",
            );
          }
          if (result === "CANCELLED") {
            return errorResponse(
              409,
              "GATHERING_NOT_OPEN",
              "Gathering is not open for approvals",
            );
          }
          const participation = await repository.getParticipation(
            gatheringId,
            participantId,
          );
          return respond(200, { participation });
        }

        const result = await repository.declineParticipation(
          gatheringId,
          participantId,
          now,
        );
        if (result === "NOT_FOUND") {
          return errorResponse(
            404,
            "PARTICIPATION_NOT_FOUND",
            "Participation request not found",
          );
        }
        if (result === "NOT_PENDING") {
          return errorResponse(
            409,
            "NOT_PENDING",
            "Participation request is not pending",
          );
        }
        const participation = await repository.getParticipation(
          gatheringId,
          participantId,
        );
        return respond(200, { participation });
      }

      return errorResponse(404, "NOT_FOUND", "Route not found");
    } catch (err) {
      console.error(
        JSON.stringify({
          message: "Unhandled error",
          error: err instanceof Error ? err.message : String(err),
        }),
      );
      return errorResponse(500, "INTERNAL_ERROR", "Internal server error");
    }
  };
}
