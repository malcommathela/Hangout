import { expect, test, type Page } from "@playwright/test";

function fakeJwt(expiresAtMs: number): string {
  const encode = (value: unknown) =>
    Buffer.from(JSON.stringify(value), "utf8")
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
  return `${encode({ alg: "none" })}.${encode({
    sub: "e2e-user",
    email: "e2e@example.com",
    exp: Math.floor(expiresAtMs / 1000),
  })}.signature`;
}

async function injectSession(page: Page, expiresAtMs: number, refreshToken: string): Promise<void> {
  const token = fakeJwt(expiresAtMs);
  await page.addInitScript(
    ({ tokenValue, expiry, refresh }) => {
      window.localStorage.setItem(
        "hh.session.v1",
        JSON.stringify({
          idToken: tokenValue,
          accessToken: tokenValue,
          refreshToken: refresh,
          email: "e2e@example.com",
          sub: "e2e-user",
          expiresAt: expiry,
        }),
      );
    },
    { tokenValue: token, expiry: expiresAtMs, refresh: refreshToken },
  );
}

const protectedRoutes = [
  ["/create", "%2Fcreate"],
  ["/hosting", "%2Fhosting"],
  ["/my-gatherings", "%2Fmy-gatherings"],
  ["/profile", "%2Fprofile"],
] as const;

test("redirects unauthenticated visitors from protected routes to sign-in with returnUrl", async ({
  page,
}) => {
  for (const [route, encoded] of protectedRoutes) {
    await page.goto(route);
    await expect(page).toHaveURL(new RegExp(`/sign-in\\?returnUrl=${encoded}`), {
      timeout: 15_000,
    });
    await expect(page.getByRole("heading", { name: "Good to see you." })).toBeVisible();
  }
});

test("keeps landing, discover and gathering details publicly accessible", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Find your people/ })).toBeVisible();

  await page.goto("/discover");
  await expect(page.getByRole("heading", { name: "Discover", exact: true })).toBeVisible();

  await page.goto("/gatherings/does-not-exist");
  await expect(page).toHaveURL(/\/gatherings\/does-not-exist/);
  await expect(
    page.getByRole("heading", { name: "We couldn't find that gathering." }),
  ).toBeVisible();
});

test.describe("with a restored valid session", () => {
  test("restores the session across reloads and allows protected routes", async ({ page }) => {
    await injectSession(page, Date.now() + 3_600_000, "refresh-token");
    await page.goto("/profile");
    await expect(page).toHaveURL(/\/profile$/);
    await page.reload();
    await expect(page).toHaveURL(/\/profile$/);
  });

  test("redirects authenticated users away from sign-in and sign-up", async ({ page }) => {
    await injectSession(page, Date.now() + 3_600_000, "refresh-token");
    await page.goto("/sign-in");
    await expect(page).toHaveURL(/\/discover$/, { timeout: 15_000 });
    await page.goto("/sign-up");
    await expect(page).toHaveURL(/\/discover$/, { timeout: 15_000 });
  });

  test("honours a preserved returnUrl after landing on sign-in while authenticated", async ({
    page,
  }) => {
    await injectSession(page, Date.now() + 3_600_000, "refresh-token");
    await page.goto("/sign-in?returnUrl=%2Fhosting");
    await expect(page).toHaveURL(/\/hosting$/, { timeout: 15_000 });
  });
});

test("clears an expired session whose refresh token is invalid and redirects to sign-in", async ({
  page,
}) => {
  await injectSession(page, Date.now() - 3_600_000, "invalid-refresh-token");
  await page.goto("/create");
  await expect(page).toHaveURL(/\/sign-in\?returnUrl=%2Fcreate/, { timeout: 30_000 });
  const stored = await page.evaluate(() => window.localStorage.getItem("hh.session.v1"));
  expect(stored).toBeNull();
});
