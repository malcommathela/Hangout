export interface UserProfile {
  userId: string;
  displayName: string;
  city: string;
  interests: string[];
  createdAt: string;
  updatedAt: string;
}

export type GatheringStatus = "OPEN" | "CANCELLED";

export interface Gathering {
  gatheringId: string;
  hostId: string;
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
  confirmedCount: number;
  status: GatheringStatus;
  createdAt: string;
  updatedAt: string;
}

export type ParticipationStatus = "PENDING" | "APPROVED" | "DECLINED";

export interface Participation {
  participationId: string;
  gatheringId: string;
  userId: string;
  status: ParticipationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface DiscoveryQuery {
  city?: string;
  activityType?: string;
  from?: string;
  limit: number;
  cursor?: string;
}

export type CancelResult = "CANCELLED" | "NOT_FOUND" | "ALREADY_CANCELLED";
export type ApproveResult =
  "APPROVED" | "NOT_FOUND" | "NOT_PENDING" | "FULL" | "CANCELLED";
export type DeclineResult = "DECLINED" | "NOT_FOUND" | "NOT_PENDING";
export type UpdateProfileResult = UserProfile | null;
