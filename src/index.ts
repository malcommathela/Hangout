import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { createHandler } from "./app";
import { DynamoRepository } from "./repository";

const required = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable ${name}`);
  return value;
};

const marshallOptions = { removeUndefinedValues: true };
const dynamoEndpoint = process.env.AWS_ENDPOINT_URL_DYNAMODB;
const client = DynamoDBDocumentClient.from(
  new DynamoDBClient(dynamoEndpoint ? { endpoint: dynamoEndpoint } : {}),
  {
    marshallOptions,
  },
);
const repository = new DynamoRepository(
  client,
  required("USERS_TABLE"),
  required("GATHERINGS_TABLE"),
  required("PARTICIPATIONS_TABLE"),
);

export const handler = createHandler(repository);
