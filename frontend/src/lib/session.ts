import {
  CognitoIdentityProviderClient,
  ConfirmSignUpCommand,
  InitiateAuthCommand,
  SignUpCommand,
} from "@aws-sdk/client-cognito-identity-provider";
import { config } from "./config";

export interface Session {
  idToken: string;
  accessToken: string;
  refreshToken: string;
  email: string;
  sub: string;
  expiresAt: number;
}

const STORAGE_KEY = "hh.session.v1";
const isLocalEndpoint = /localhost|127\.0\.0\.1|4566/.test(config.cognitoEndpoint);

export function cognitoClient(): CognitoIdentityProviderClient {
  return new CognitoIdentityProviderClient({
    region: config.cognitoRegion,
    endpoint: config.cognitoEndpoint || undefined,
    ...(isLocalEndpoint
      ? { credentials: { accessKeyId: "test", secretAccessKey: "test" } }
      : {}),
  });
}

export function decodeJwtPayload(token: string): Record<string, unknown> {
  const part = token.split(".")[1];
  if (!part) return {};
  const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
}

function readStoredSession(): Session | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function storeSession(session: Session): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  window.localStorage.removeItem(STORAGE_KEY);
}

export function getStoredSession(): Session | null {
  return readStoredSession();
}

export function idTokenExpiryMs(session: Session): number | null {
  try {
    const payload = decodeJwtPayload(session.idToken || session.accessToken);
    return typeof payload.exp === "number" ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

export function sessionExpiryMs(session: Session): number {
  const fromToken = idTokenExpiryMs(session);
  return fromToken === null ? session.expiresAt : Math.min(session.expiresAt || fromToken, fromToken);
}

export type SessionRestoreDecision = "valid" | "refresh" | "clear";

export function sessionRestoreDecision(session: Session | null, now: number = Date.now()): SessionRestoreDecision {
  if (!session || !(session.idToken || session.accessToken)) return "clear";
  if (sessionExpiryMs(session) - now > 60_000) return "valid";
  return session.refreshToken ? "refresh" : "clear";
}

export function isSessionExpired(session: Session, now: number = Date.now()): boolean {
  return sessionRestoreDecision(session, now) !== "valid";
}

function sessionFromAuthResult(
  email: string,
  result: { IdToken?: string; AccessToken?: string; RefreshToken?: string; ExpiresIn?: number },
  previousRefreshToken?: string,
  previousIdToken?: string,
): Session {
  const idToken = result.IdToken ?? previousIdToken ?? "";
  const payload = decodeJwtPayload(idToken);
  return {
    idToken,
    accessToken: result.AccessToken ?? "",
    refreshToken: result.RefreshToken ?? previousRefreshToken ?? "",
    email: typeof payload.email === "string" ? payload.email : email,
    sub: typeof payload.sub === "string" ? payload.sub : "",
    expiresAt: typeof payload.exp === "number" ? payload.exp * 1000 : Date.now() + (result.ExpiresIn ?? 3600) * 1000,
  };
}

export async function signInWithPassword(email: string, password: string): Promise<Session> {
  const response = await cognitoClient().send(
    new InitiateAuthCommand({
      ClientId: config.userPoolClientId,
      AuthFlow: "USER_PASSWORD_AUTH",
      AuthParameters: { USERNAME: email, PASSWORD: password },
    }),
  );
  if (!response.AuthenticationResult?.IdToken) {
    throw new Error(response.ChallengeName ? `Additional verification (${response.ChallengeName}) is required` : "Sign-in failed");
  }
  const session = sessionFromAuthResult(email, response.AuthenticationResult);
  storeSession(session);
  return session;
}

export async function signUpWithPassword(
  email: string,
  password: string,
): Promise<{ confirmed: boolean }> {
  const response = await cognitoClient().send(
    new SignUpCommand({
      ClientId: config.userPoolClientId,
      Username: email,
      Password: password,
      UserAttributes: [{ Name: "email", Value: email }],
    }),
  );
  return { confirmed: response.UserConfirmed ?? false };
}

export async function forgotPassword(email: string): Promise<void> {
  const { ForgotPasswordCommand } = await import("@aws-sdk/client-cognito-identity-provider");
  await cognitoClient().send(
    new ForgotPasswordCommand({ ClientId: config.userPoolClientId, Username: email }),
  );
}

export async function confirmForgotPassword(email: string, code: string, newPassword: string): Promise<void> {
  const { ConfirmForgotPasswordCommand } = await import("@aws-sdk/client-cognito-identity-provider");
  await cognitoClient().send(
    new ConfirmForgotPasswordCommand({
      ClientId: config.userPoolClientId,
      Username: email,
      ConfirmationCode: code,
      Password: newPassword,
    }),
  );
}

export async function confirmSignUp(email: string, code: string): Promise<void> {
  await cognitoClient().send(
    new ConfirmSignUpCommand({
      ClientId: config.userPoolClientId,
      Username: email,
      ConfirmationCode: code,
    }),
  );
}

async function refreshStoredSession(session: Session): Promise<Session | null> {
  try {
    const response = await cognitoClient().send(
      new InitiateAuthCommand({
        ClientId: config.userPoolClientId,
        AuthFlow: "REFRESH_TOKEN_AUTH",
        AuthParameters: { REFRESH_TOKEN: session.refreshToken },
      }),
    );
    const result = response.AuthenticationResult;
    if (!result?.IdToken && !result?.AccessToken) throw new Error("Refresh returned no tokens");
    const refreshed = sessionFromAuthResult(session.email, result, session.refreshToken, session.idToken);
    storeSession(refreshed);
    window.dispatchEvent(new Event("hh-session-changed"));
    return refreshed;
  } catch {
    clearSession();
    window.dispatchEvent(new Event("hh-session-changed"));
    return null;
  }
}

export async function restoreSession(): Promise<Session | null> {
  const session = readStoredSession();
  const decision = sessionRestoreDecision(session);
  if (decision === "valid") return session;
  if (decision === "refresh" && session) return refreshStoredSession(session);
  if (session) {
    clearSession();
    window.dispatchEvent(new Event("hh-session-changed"));
  }
  return null;
}

export async function getValidAccessToken(): Promise<string | null> {
  const session = await restoreSession();
  return session ? session.idToken || session.accessToken : null;
}

export function cognitoErrorMessage(err: unknown): string {
  const name = (err as { name?: string }).name;
  if (name === "UserNotConfirmedException") return "Please confirm your email with the code we sent you.";
  if (name === "NotAuthorizedException") return "Email or password is incorrect.";
  if (name === "UsernameExistsException") return "An account with this email already exists. Try signing in.";
  if (name === "InvalidPasswordException") {
    return "Password must be at least 8 characters and include upper and lower case letters, a number, and a symbol.";
  }
  if (name === "CodeMismatchException") return "That confirmation code is not correct.";
  if (err instanceof Error) return err.message;
  return "Something went wrong. Please try again.";
}
