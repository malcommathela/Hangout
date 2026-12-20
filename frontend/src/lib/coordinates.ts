import type { Gathering } from "./types";

export function hasValidCoordinates(
  gathering: Pick<Gathering, "longitude" | "latitude">,
): gathering is Gathering & { longitude: number; latitude: number } {
  return (
    typeof gathering.longitude === "number" &&
    typeof gathering.latitude === "number" &&
    Number.isFinite(gathering.longitude) &&
    Number.isFinite(gathering.latitude) &&
    gathering.longitude >= -180 &&
    gathering.longitude <= 180 &&
    gathering.latitude >= -90 &&
    gathering.latitude <= 90
  );
}

export function parseCoordinatePair(
  longitude: string,
  latitude: string,
): { longitude: number; latitude: number } | { error: string } | null {
  const lngTrimmed = longitude.trim();
  const latTrimmed = latitude.trim();
  if (!lngTrimmed && !latTrimmed) return null;
  if (!lngTrimmed || !latTrimmed)
    return { error: "Add both longitude and latitude for the venue, or leave both blank." };
  const lng = Number(lngTrimmed);
  const lat = Number(latTrimmed);
  if (!Number.isFinite(lng) || lng < -180 || lng > 180)
    return { error: "Longitude must be a number between -180 and 180." };
  if (!Number.isFinite(lat) || lat < -90 || lat > 90)
    return { error: "Latitude must be a number between -90 and 90." };
  return { longitude: lng, latitude: lat };
}
