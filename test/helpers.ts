import { APIGatewayProxyEvent } from "aws-lambda";

export function event(
  partial: Partial<APIGatewayProxyEvent> & { sub?: string },
): APIGatewayProxyEvent {
  const { sub, ...rest } = partial;
  return {
    httpMethod: "GET",
    path: "/",
    headers: {},
    multiValueHeaders: {},
    queryStringParameters: null,
    multiValueQueryStringParameters: null,
    stageVariables: null,
    requestContext: sub
      ? ({
          authorizer: { claims: { sub } },
        } as unknown as APIGatewayProxyEvent["requestContext"])
      : ({} as APIGatewayProxyEvent["requestContext"]),
    resource: "/",
    body: null,
    isBase64Encoded: false,
    pathParameters: null,
    ...rest,
  } as APIGatewayProxyEvent;
}

export function parseBody(result: { body: string }) {
  return JSON.parse(result.body) as Record<string, unknown>;
}
