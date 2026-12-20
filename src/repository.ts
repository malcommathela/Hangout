import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  TransactWriteCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import {
  ApproveResult,
  CancelResult,
  DeclineResult,
  DiscoveryQuery,
  Gathering,
  Participation,
  UserProfile,
} from "./types";

export interface Repository {
  createProfile(profile: UserProfile): Promise<boolean>;
  getProfile(userId: string): Promise<UserProfile | null>;
  updateProfile(
    userId: string,
    patch: Partial<Pick<UserProfile, "displayName" | "city" | "interests">> & {
      updatedAt: string;
    },
  ): Promise<UserProfile | null>;
  createGathering(gathering: Gathering): Promise<void>;
  getGathering(gatheringId: string): Promise<Gathering | null>;
  listOpenGatherings(
    query: DiscoveryQuery,
  ): Promise<{ items: Gathering[]; nextCursor?: string }>;
  cancelGathering(
    gatheringId: string,
    updatedAt: string,
  ): Promise<CancelResult>;
  createParticipation(participation: Participation): Promise<boolean>;
  getParticipation(
    gatheringId: string,
    userId: string,
  ): Promise<Participation | null>;
  listParticipationsForGathering(gatheringId: string): Promise<Participation[]>;
  listParticipationsForUser(userId: string): Promise<Participation[]>;
  approveParticipation(
    gatheringId: string,
    userId: string,
    updatedAt: string,
  ): Promise<ApproveResult>;
  declineParticipation(
    gatheringId: string,
    userId: string,
    updatedAt: string,
  ): Promise<DeclineResult>;
}

export function encodeCursor(key: string): string {
  return Buffer.from(key, "utf8").toString("base64url");
}

export function decodeCursor(cursor: string): string {
  return Buffer.from(cursor, "base64url").toString("utf8");
}

export function applyDiscovery(
  gatherings: Gathering[],
  query: DiscoveryQuery,
): { items: Gathering[]; nextCursor?: string } {
  const filtered = gatherings
    .filter((g) => g.status === "OPEN")
    .filter(
      (g) => !query.city || g.city.toLowerCase() === query.city.toLowerCase(),
    )
    .filter(
      (g) =>
        !query.activityType ||
        g.activityType.toLowerCase() === query.activityType.toLowerCase(),
    )
    .filter((g) => !query.from || g.startTime >= query.from)
    .sort(
      (a, b) =>
        a.startTime.localeCompare(b.startTime) ||
        a.gatheringId.localeCompare(b.gatheringId),
    );
  let start = 0;
  if (query.cursor) {
    const key = decodeCursor(query.cursor);
    const idx = filtered.findIndex(
      (g) => `${g.startTime}#${g.gatheringId}` === key,
    );
    start =
      idx >= 0
        ? idx + 1
        : filtered.findIndex((g) => `${g.startTime}#${g.gatheringId}` > key);
    if (start < 0) start = filtered.length;
  }
  const items = filtered.slice(start, start + query.limit);
  const last = items[items.length - 1];
  const hasMore = start + items.length < filtered.length;
  return {
    items,
    nextCursor:
      hasMore && last
        ? encodeCursor(`${last.startTime}#${last.gatheringId}`)
        : undefined,
  };
}

function toProfile(
  item: Record<string, unknown> | undefined,
): UserProfile | null {
  if (!item) return null;
  return {
    userId: String(item.userId),
    displayName: String(item.displayName),
    city: String(item.city),
    interests: Array.isArray(item.interests) ? item.interests.map(String) : [],
    createdAt: String(item.createdAt),
    updatedAt: String(item.updatedAt),
  };
}

function toGathering(
  item: Record<string, unknown> | undefined,
): Gathering | null {
  if (!item) return null;
  return {
    gatheringId: String(item.gatheringId),
    hostId: String(item.hostId),
    title: String(item.title),
    description: String(item.description),
    activityType: String(item.activityType),
    venueName: String(item.venueName),
    venueAddress: String(item.venueAddress),
    city: String(item.city),
    ...(typeof item.longitude === "number" && typeof item.latitude === "number"
      ? { longitude: item.longitude, latitude: item.latitude }
      : {}),
    startTime: String(item.startTime),
    capacity: Number(item.capacity),
    ...(typeof item.imageAssetId === "string" && item.imageAssetId
      ? { imageAssetId: item.imageAssetId }
      : {}),
    confirmedCount: Number(item.confirmedCount ?? 0),
    status: item.status === "CANCELLED" ? "CANCELLED" : "OPEN",
    createdAt: String(item.createdAt),
    updatedAt: String(item.updatedAt),
  };
}

function toParticipation(
  item: Record<string, unknown> | undefined,
): Participation | null {
  if (!item) return null;
  return {
    participationId: String(item.participationId),
    gatheringId: String(item.gatheringId),
    userId: String(item.userId),
    status: item.status as Participation["status"],
    createdAt: String(item.createdAt),
    updatedAt: String(item.updatedAt),
  };
}

export class DynamoRepository implements Repository {
  constructor(
    private readonly client: DynamoDBDocumentClient,
    private readonly usersTable: string,
    private readonly gatheringsTable: string,
    private readonly participationsTable: string,
  ) {}

  private userKey(userId: string) {
    return { PK: `USER#${userId}`, SK: `PROFILE#${userId}` };
  }

  private gatheringKey(gatheringId: string) {
    return { PK: `GATHERING#${gatheringId}`, SK: `GATHERING#${gatheringId}` };
  }

  private participationKey(gatheringId: string, userId: string) {
    return { PK: `GATHERING#${gatheringId}`, SK: `USER#${userId}` };
  }

  async createProfile(profile: UserProfile): Promise<boolean> {
    try {
      await this.client.send(
        new PutCommand({
          TableName: this.usersTable,
          Item: { ...this.userKey(profile.userId), ...profile },
          ConditionExpression:
            "attribute_not_exists(PK) AND attribute_not_exists(SK)",
        }),
      );
      return true;
    } catch (err) {
      if ((err as { name?: string }).name === "ConditionalCheckFailedException")
        return false;
      throw err;
    }
  }

  async getProfile(userId: string): Promise<UserProfile | null> {
    const result = await this.client.send(
      new GetCommand({ TableName: this.usersTable, Key: this.userKey(userId) }),
    );
    return toProfile(result.Item as Record<string, unknown> | undefined);
  }

  async updateProfile(
    userId: string,
    patch: Partial<Pick<UserProfile, "displayName" | "city" | "interests">> & {
      updatedAt: string;
    },
  ): Promise<UserProfile | null> {
    const names: Record<string, string> = { "#updatedAt": "updatedAt" };
    const values: Record<string, unknown> = { ":updatedAt": patch.updatedAt };
    const sets: string[] = ["#updatedAt = :updatedAt"];
    if (patch.displayName !== undefined) {
      names["#displayName"] = "displayName";
      values[":displayName"] = patch.displayName;
      sets.push("#displayName = :displayName");
    }
    if (patch.city !== undefined) {
      names["#city"] = "city";
      values[":city"] = patch.city;
      sets.push("#city = :city");
    }
    if (patch.interests !== undefined) {
      names["#interests"] = "interests";
      values[":interests"] = patch.interests;
      sets.push("#interests = :interests");
    }
    try {
      const result = await this.client.send(
        new UpdateCommand({
          TableName: this.usersTable,
          Key: this.userKey(userId),
          UpdateExpression: `SET ${sets.join(", ")}`,
          ConditionExpression: "attribute_exists(PK) AND attribute_exists(SK)",
          ExpressionAttributeNames: names,
          ExpressionAttributeValues: values,
          ReturnValues: "ALL_NEW",
        }),
      );
      return toProfile(
        result.Attributes as Record<string, unknown> | undefined,
      );
    } catch (err) {
      if ((err as { name?: string }).name === "ConditionalCheckFailedException")
        return null;
      throw err;
    }
  }

  async createGathering(gathering: Gathering): Promise<void> {
    await this.client.send(
      new PutCommand({
        TableName: this.gatheringsTable,
        Item: {
          ...this.gatheringKey(gathering.gatheringId),
          ...gathering,
          GSI1PK: "STATUS#OPEN",
          GSI1SK: `${gathering.startTime}#${gathering.gatheringId}`,
        },
        ConditionExpression:
          "attribute_not_exists(PK) AND attribute_not_exists(SK)",
      }),
    );
  }

  async getGathering(gatheringId: string): Promise<Gathering | null> {
    const result = await this.client.send(
      new GetCommand({
        TableName: this.gatheringsTable,
        Key: this.gatheringKey(gatheringId),
      }),
    );
    return toGathering(result.Item as Record<string, unknown> | undefined);
  }

  async listOpenGatherings(
    query: DiscoveryQuery,
  ): Promise<{ items: Gathering[]; nextCursor?: string }> {
    const items: Gathering[] = [];
    let exclusiveStartKey: Record<string, unknown> | undefined;
    do {
      const result = await this.client.send(
        new QueryCommand({
          TableName: this.gatheringsTable,
          IndexName: "GSI1",
          KeyConditionExpression: "GSI1PK = :pk",
          ExpressionAttributeValues: { ":pk": "STATUS#OPEN" },
          ExclusiveStartKey: exclusiveStartKey,
        }),
      );
      for (const item of result.Items ?? []) {
        const gathering = toGathering(item as Record<string, unknown>);
        if (gathering) items.push(gathering);
      }
      exclusiveStartKey = result.LastEvaluatedKey as
        Record<string, unknown> | undefined;
    } while (exclusiveStartKey);
    return applyDiscovery(items, query);
  }

  async cancelGathering(
    gatheringId: string,
    updatedAt: string,
  ): Promise<CancelResult> {
    try {
      await this.client.send(
        new UpdateCommand({
          TableName: this.gatheringsTable,
          Key: this.gatheringKey(gatheringId),
          UpdateExpression:
            "SET #status = :cancelled, updatedAt = :now, GSI1PK = :pk",
          ConditionExpression:
            "attribute_exists(PK) AND attribute_exists(SK) AND #status = :open",
          ExpressionAttributeNames: { "#status": "status" },
          ExpressionAttributeValues: {
            ":cancelled": "CANCELLED",
            ":open": "OPEN",
            ":now": updatedAt,
            ":pk": "STATUS#CANCELLED",
          },
        }),
      );
      return "CANCELLED";
    } catch (err) {
      if ((err as { name?: string }).name !== "ConditionalCheckFailedException")
        throw err;
      const existing = await this.getGathering(gatheringId);
      return existing ? "ALREADY_CANCELLED" : "NOT_FOUND";
    }
  }

  async createParticipation(participation: Participation): Promise<boolean> {
    try {
      await this.client.send(
        new PutCommand({
          TableName: this.participationsTable,
          Item: {
            ...this.participationKey(
              participation.gatheringId,
              participation.userId,
            ),
            ...participation,
            GSI1PK: `USER#${participation.userId}`,
            GSI1SK: `${participation.createdAt}#${participation.participationId}`,
          },
          ConditionExpression:
            "attribute_not_exists(PK) AND attribute_not_exists(SK)",
        }),
      );
      return true;
    } catch (err) {
      if ((err as { name?: string }).name === "ConditionalCheckFailedException")
        return false;
      throw err;
    }
  }

  async getParticipation(
    gatheringId: string,
    userId: string,
  ): Promise<Participation | null> {
    const result = await this.client.send(
      new GetCommand({
        TableName: this.participationsTable,
        Key: this.participationKey(gatheringId, userId),
      }),
    );
    return toParticipation(result.Item as Record<string, unknown> | undefined);
  }

  async listParticipationsForGathering(
    gatheringId: string,
  ): Promise<Participation[]> {
    const items: Participation[] = [];
    let exclusiveStartKey: Record<string, unknown> | undefined;
    do {
      const result = await this.client.send(
        new QueryCommand({
          TableName: this.participationsTable,
          KeyConditionExpression: "PK = :pk",
          ExpressionAttributeValues: { ":pk": `GATHERING#${gatheringId}` },
          ExclusiveStartKey: exclusiveStartKey,
        }),
      );
      for (const item of result.Items ?? []) {
        const participation = toParticipation(item as Record<string, unknown>);
        if (participation) items.push(participation);
      }
      exclusiveStartKey = result.LastEvaluatedKey as
        Record<string, unknown> | undefined;
    } while (exclusiveStartKey);
    return items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async listParticipationsForUser(userId: string): Promise<Participation[]> {
    const items: Participation[] = [];
    let exclusiveStartKey: Record<string, unknown> | undefined;
    do {
      const result = await this.client.send(
        new QueryCommand({
          TableName: this.participationsTable,
          IndexName: "GSI1",
          KeyConditionExpression: "GSI1PK = :pk",
          ExpressionAttributeValues: { ":pk": `USER#${userId}` },
          ExclusiveStartKey: exclusiveStartKey,
        }),
      );
      for (const item of result.Items ?? []) {
        const participation = toParticipation(item as Record<string, unknown>);
        if (participation) items.push(participation);
      }
      exclusiveStartKey = result.LastEvaluatedKey as
        Record<string, unknown> | undefined;
    } while (exclusiveStartKey);
    return items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async approveParticipation(
    gatheringId: string,
    userId: string,
    updatedAt: string,
  ): Promise<ApproveResult> {
    try {
      await this.client.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Update: {
                TableName: this.gatheringsTable,
                Key: this.gatheringKey(gatheringId),
                UpdateExpression:
                  "SET confirmedCount = confirmedCount + :one, updatedAt = :now",
                ConditionExpression:
                  "attribute_exists(PK) AND #status = :open AND confirmedCount < #capacity",
                ExpressionAttributeNames: {
                  "#status": "status",
                  "#capacity": "capacity",
                },
                ExpressionAttributeValues: {
                  ":open": "OPEN",
                  ":one": 1,
                  ":now": updatedAt,
                },
              },
            },
            {
              Update: {
                TableName: this.participationsTable,
                Key: this.participationKey(gatheringId, userId),
                UpdateExpression: "SET #status = :approved, updatedAt = :now",
                ConditionExpression:
                  "attribute_exists(PK) AND attribute_exists(SK) AND #status = :pending",
                ExpressionAttributeNames: { "#status": "status" },
                ExpressionAttributeValues: {
                  ":approved": "APPROVED",
                  ":pending": "PENDING",
                  ":now": updatedAt,
                },
              },
            },
          ],
        }),
      );
      return "APPROVED";
    } catch (err) {
      if ((err as { name?: string }).name !== "TransactionCanceledException")
        throw err;
      const [gathering, participation] = await Promise.all([
        this.getGathering(gatheringId),
        this.getParticipation(gatheringId, userId),
      ]);
      if (!participation) return "NOT_FOUND";
      if (participation.status !== "PENDING") return "NOT_PENDING";
      if (!gathering || gathering.status === "CANCELLED") return "CANCELLED";
      return "FULL";
    }
  }

  async declineParticipation(
    gatheringId: string,
    userId: string,
    updatedAt: string,
  ): Promise<DeclineResult> {
    try {
      await this.client.send(
        new UpdateCommand({
          TableName: this.participationsTable,
          Key: this.participationKey(gatheringId, userId),
          UpdateExpression: "SET #status = :declined, updatedAt = :now",
          ConditionExpression:
            "attribute_exists(PK) AND attribute_exists(SK) AND #status = :pending",
          ExpressionAttributeNames: { "#status": "status" },
          ExpressionAttributeValues: {
            ":declined": "DECLINED",
            ":pending": "PENDING",
            ":now": updatedAt,
          },
        }),
      );
      return "DECLINED";
    } catch (err) {
      if ((err as { name?: string }).name !== "ConditionalCheckFailedException")
        throw err;
      const existing = await this.getParticipation(gatheringId, userId);
      return existing ? "NOT_PENDING" : "NOT_FOUND";
    }
  }
}
