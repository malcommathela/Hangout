import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { z, ZodError } from "zod";
import { Repository } from "./repository";
import { createProfileSchema, updateProfileSchema } from "./validation";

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

export function createHandler(repository: Repository) {
  return async (
    event: APIGatewayProxyEvent,
  ): Promise<APIGatewayProxyResult> => {
    try {
      const method = event.httpMethod;
      const path = event.path || "/";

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
