import { TransactWriteCommand } from "@aws-sdk/lib-dynamodb";
import { describe, expect, it, vi } from "vitest";
import { DynamoRepository } from "../src/repository";

describe("DynamoRepository transaction commands", () => {
  it("uses an expression attribute name for the reserved word capacity", async () => {
    const send = vi.fn(async (..._args: unknown[]) => ({}));
    const client = { send } as unknown as ConstructorParameters<
      typeof DynamoRepository
    >[0];
    const repository = new DynamoRepository(
      client,
      "users",
      "gatherings",
      "participations",
    );

    const result = await repository.approveParticipation(
      "g1",
      "u1",
      "2026-12-17T00:00:00.000Z",
    );

    expect(result).toBe("APPROVED");
    expect(send).toHaveBeenCalledTimes(1);
    const command = send.mock.calls[0][0] as unknown as TransactWriteCommand;
    const gatheringUpdate = command.input.TransactItems?.[0]?.Update;
    expect(gatheringUpdate?.ExpressionAttributeNames).toMatchObject({
      "#capacity": "capacity",
    });
    expect(gatheringUpdate?.ConditionExpression).toContain("#capacity");
    expect(gatheringUpdate?.ConditionExpression).not.toContain("< capacity");
  });
});
