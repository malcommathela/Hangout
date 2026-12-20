export interface Gathering {
  gatheringId: string;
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
  status: "OPEN" | "CANCELLED";
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  userId: string;
  displayName: string;
  city: string;
  interests: string[];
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

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: Array<{ path: string; message: string }>;
  };
}
