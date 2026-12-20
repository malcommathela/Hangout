import { describe, expect, it } from "vitest";
import {
  returnUrlFromSearch,
  safeReturnUrl,
  signInUrlFor,
} from "../frontend/src/lib/redirect";
import {
  isSessionExpired,
  sessionExpiryMs,
  sessionRestoreDecision,
  type Session,
} from "../frontend/src/lib/session";

function fakeJwt(expiresAtSeconds: number): string {
  const encode = (value: unknown) =>
    Buffer.from(JSON.stringify(value), "utf8").toString("base64url");
  return `${encode({ alg: "none" })}.${encode({
    sub: "user-1",
    email: "alex@example.com",
    exp: expiresAtSeconds,
  })}.signature`;
}

function sessionWith(expiresAt: number, overrides: Partial<Session> = {}): Session {
  return {
    idToken: fakeJwt(Math.floor(expiresAt / 1000)),
    accessToken: fakeJwt(Math.floor(expiresAt / 1000)),
    refreshToken: "refresh-token",
    email: "alex@example.com",
    sub: "user-1",
    expiresAt,
    ...overrides,
  };
}

describe("safe return URLs", () => {
  it("preserves requested paths including query strings", () => {
    expect(safeReturnUrl("/create")).toBe("/create");
    expect(safeReturnUrl("/my-gatherings?tab=joined")).toBe("/my-gatherings?tab=joined");
    expect(safeReturnUrl("/gatherings/abc")).toBe("/gatherings/abc");
    expect(returnUrlFromSearch("?returnUrl=%2Fhosting%3Fx%3D1")).toBe("/hosting?x=1");
  });

  it("falls back for missing, external or auth-page targets", () => {
    expect(safeReturnUrl(null)).toBe("/discover");
    expect(safeReturnUrl("")).toBe("/discover");
    expect(safeReturnUrl("https://evil.example/phish")).toBe("/discover");
    expect(safeReturnUrl("//evil.example/phish")).toBe("/discover");
    expect(safeReturnUrl("/\\evil.example")).toBe("/discover");
    expect(safeReturnUrl("relative/path")).toBe("/discover");
    expect(safeReturnUrl("/sign-in")).toBe("/discover");
    expect(safeReturnUrl("/sign-up?returnUrl=%2Fprofile")).toBe("/discover");
  });

  it("builds sign-in URLs carrying the original destination without looping", () => {
    expect(signInUrlFor("/profile")).toBe("/sign-in?returnUrl=%2Fprofile");
    expect(signInUrlFor("/sign-in")).toBe("/sign-in");
    expect(signInUrlFor("/sign-up")).toBe("/sign-in");
  });
});

describe("session restoration decisions", () => {
  const now = Date.now();

  it("treats a session with comfortably valid tokens as valid", () => {
    const session = sessionWith(now + 3_600_000);
    expect(sessionRestoreDecision(session, now)).toBe("valid");
    expect(isSessionExpired(session, now)).toBe(false);
  });

  it("refreshes when access and ID tokens are expired but a refresh token exists", () => {
    const session = sessionWith(now - 60_000);
    expect(sessionRestoreDecision(session, now)).toBe("refresh");
    expect(isSessionExpired(session, now)).toBe(true);
  });

  it("clears expired sessions that have no refresh token", () => {
    const session = sessionWith(now - 60_000, { refreshToken: "" });
    expect(sessionRestoreDecision(session, now)).toBe("clear");
  });

  it("clears missing or tokenless sessions", () => {
    expect(sessionRestoreDecision(null, now)).toBe("clear");
    expect(
      sessionRestoreDecision(sessionWith(now + 3_600_000, { idToken: "", accessToken: "" }), now),
    ).toBe("clear");
  });

  it("honours the ID token expiry even when stored expiresAt is stale-future", () => {
    const tokenExpiry = now - 120_000;
    const session = sessionWith(now + 3_600_000, {
      idToken: fakeJwt(Math.floor(tokenExpiry / 1000)),
      accessToken: fakeJwt(Math.floor(tokenExpiry / 1000)),
    });
    expect(sessionExpiryMs(session)).toBeLessThanOrEqual(now);
    expect(sessionRestoreDecision(session, now)).toBe("refresh");
  });

  it("refreshes sessions inside the sixty second safety window", () => {
    const session = sessionWith(now + 30_000);
    expect(sessionRestoreDecision(session, now)).toBe("refresh");
  });
});
