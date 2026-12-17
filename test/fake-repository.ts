import { applyDiscovery, Repository } from "../src/repository";
import {
  ApproveResult,
  CancelResult,
  DeclineResult,
  Gathering,
  Participation,
  UserProfile,
} from "../src/types";

export class FakeRepository implements Repository {
  profiles = new Map<string, UserProfile>();
  gatherings = new Map<string, Gathering>();
  participations = new Map<string, Participation>();

  private key(gatheringId: string, userId: string) {
    return `${gatheringId}#${userId}`;
  }

  async createProfile(profile: UserProfile): Promise<boolean> {
    if (this.profiles.has(profile.userId)) return false;
    this.profiles.set(profile.userId, {
      ...profile,
      interests: [...profile.interests],
    });
    return true;
  }

  async getProfile(userId: string): Promise<UserProfile | null> {
    const profile = this.profiles.get(userId);
    return profile ? { ...profile, interests: [...profile.interests] } : null;
  }

  async updateProfile(
    userId: string,
    patch: Partial<Pick<UserProfile, "displayName" | "city" | "interests">> & {
      updatedAt: string;
    },
  ): Promise<UserProfile | null> {
    const existing = this.profiles.get(userId);
    if (!existing) return null;
    const updated: UserProfile = {
      ...existing,
      ...(patch.displayName !== undefined
        ? { displayName: patch.displayName }
        : {}),
      ...(patch.city !== undefined ? { city: patch.city } : {}),
      ...(patch.interests !== undefined
        ? { interests: [...patch.interests] }
        : {}),
      updatedAt: patch.updatedAt,
    };
    this.profiles.set(userId, updated);
    return { ...updated, interests: [...updated.interests] };
  }

  async createGathering(gathering: Gathering): Promise<void> {
    this.gatherings.set(gathering.gatheringId, { ...gathering });
  }

  async getGathering(gatheringId: string): Promise<Gathering | null> {
    const gathering = this.gatherings.get(gatheringId);
    return gathering ? { ...gathering } : null;
  }

  async listOpenGatherings(
    query: Parameters<Repository["listOpenGatherings"]>[0],
  ) {
    return applyDiscovery(
      [...this.gatherings.values()].map((g) => ({ ...g })),
      query,
    );
  }

  async cancelGathering(
    gatheringId: string,
    updatedAt: string,
  ): Promise<CancelResult> {
    const gathering = this.gatherings.get(gatheringId);
    if (!gathering) return "NOT_FOUND";
    if (gathering.status === "CANCELLED") return "ALREADY_CANCELLED";
    gathering.status = "CANCELLED";
    gathering.updatedAt = updatedAt;
    return "CANCELLED";
  }

  async createParticipation(participation: Participation): Promise<boolean> {
    const key = this.key(participation.gatheringId, participation.userId);
    if (this.participations.has(key)) return false;
    this.participations.set(key, { ...participation });
    return true;
  }

  async getParticipation(
    gatheringId: string,
    userId: string,
  ): Promise<Participation | null> {
    const participation = this.participations.get(
      this.key(gatheringId, userId),
    );
    return participation ? { ...participation } : null;
  }

  async listParticipationsForGathering(
    gatheringId: string,
  ): Promise<Participation[]> {
    return [...this.participations.values()]
      .filter((p) => p.gatheringId === gatheringId)
      .map((p) => ({ ...p }))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async listParticipationsForUser(userId: string): Promise<Participation[]> {
    return [...this.participations.values()]
      .filter((p) => p.userId === userId)
      .map((p) => ({ ...p }))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async approveParticipation(
    gatheringId: string,
    userId: string,
    updatedAt: string,
  ): Promise<ApproveResult> {
    const gathering = this.gatherings.get(gatheringId);
    const participation = this.participations.get(
      this.key(gatheringId, userId),
    );
    if (!participation) return "NOT_FOUND";
    if (participation.status !== "PENDING") return "NOT_PENDING";
    if (!gathering || gathering.status === "CANCELLED") return "CANCELLED";
    if (gathering.confirmedCount >= gathering.capacity) return "FULL";
    gathering.confirmedCount += 1;
    gathering.updatedAt = updatedAt;
    participation.status = "APPROVED";
    participation.updatedAt = updatedAt;
    return "APPROVED";
  }

  async declineParticipation(
    gatheringId: string,
    userId: string,
    updatedAt: string,
  ): Promise<DeclineResult> {
    const participation = this.participations.get(
      this.key(gatheringId, userId),
    );
    if (!participation) return "NOT_FOUND";
    if (participation.status !== "PENDING") return "NOT_PENDING";
    participation.status = "DECLINED";
    participation.updatedAt = updatedAt;
    return "DECLINED";
  }
}
