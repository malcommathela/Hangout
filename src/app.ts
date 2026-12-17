import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { Repository } from "./repository";

type Headers = Record<string, string>;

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

export function createHandler(repository: Repository) {
  return async (
    event: APIGatewayProxyEvent,
  ): Promise<APIGatewayProxyResult> => {
    try {
      const method = event.httpMethod;
      const path = event.path || "/";
      void repository;
      void errorResponse;
      if (method === "GET" && path === "/health") {
        return respond(200, { status: "ok" });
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

export type { Headers };
