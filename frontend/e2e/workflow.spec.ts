import { execSync } from "child_process";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";

const runId = `${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
const password = "Hangout1!";
const city = "London";

function credentials(label: string) {
  return { email: `e2e-${runId}-${label}@example.com`, name: `E2E ${label}` };
}

function tomorrow(): string {
  const date = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

async function signUp(
  page: Page,
  user: { email: string; name: string },
): Promise<void> {
  await page.goto("/sign-up");
  await page.getByLabel("Display name").fill(user.name);
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Continue" }).first().click();
  await page.getByRole("button", { name: "Coffee" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("City").fill(city);
  await page.getByRole("button", { name: "Create my profile" }).click();
  const codeInput = page.getByLabel("Confirmation code");
  await expect
    .poll(async () => page.url().includes("/discover") || (await codeInput.isVisible().catch(() => false)), {
      timeout: 15_000,
    })
    .toBe(true);
  if (await codeInput.isVisible().catch(() => false)) {
    const pattern = new RegExp(`Confirmation code for Cognito user ${user.email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}: (\\d+)`);
    let code: string | null = null;
    for (let attempt = 0; attempt < 20 && !code; attempt += 1) {
      const logs = execSync("docker logs localstack-hangout --tail 200", { encoding: "utf8" });
      code = logs.match(pattern)?.[1] ?? null;
      if (!code) await page.waitForTimeout(500);
    }
    if (!code) throw new Error("Confirmation code not found in LocalStack logs");
    await codeInput.fill(code);
    await page.getByRole("button", { name: "Confirm and join" }).click();
  }
  await expect(page).toHaveURL(/\/discover/, { timeout: 30_000 });
}

async function signIn(page: Page, user: { email: string }): Promise<void> {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/discover/, { timeout: 30_000 });
}

async function signOut(page: Page): Promise<void> {
  await page.goto("/profile");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("link", { name: "Join" }).first()).toBeVisible();
}

async function createGathering(
  page: Page,
  overrides: { title: string; capacity?: string },
): Promise<void> {
  await page.goto("/create");
  await page.getByLabel("Gathering title").fill(overrides.title);
  await page.getByLabel("Description").fill("A small, welcoming gathering planned through Holiday Hangout.");
  await page.getByRole("button", { name: "Coffee" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Date", { exact: true }).fill(tomorrow());
  await page.getByLabel("Time", { exact: true }).fill("10:00");
  await page.getByLabel("Public venue name").fill("Pavilion Café");
  await page.getByLabel("City", { exact: true }).fill(city);
  await page.getByLabel("Public venue address").fill("1 Park Lane, London");
  await page.getByLabel("Venue longitude (optional)").fill("-0.1278");
  await page.getByLabel("Venue latitude (optional)").fill("51.5074");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Maximum capacity").fill(overrides.capacity ?? "6");
  await page.screenshot({ path: `test-results/screenshots/create-${overrides.title.slice(0, 12)}.png`, fullPage: true });
  await page.getByRole("button", { name: "Publish gathering" }).click();
  await expect(page).toHaveURL(/\/hosting/, { timeout: 30_000 });
  await expect(page.getByText("Your gathering is published")).toBeVisible();
}

test("complete host-to-participant workflow against the local backend", async ({ browser }) => {
  const mainTitle = `E2E Coffee ${runId}`;
  const cancelTitle = `E2E Cancel ${runId}`;
  const host = credentials("host");
  const participant = credentials("participant");
  const contender = credentials("contender");

  const hostContext: BrowserContext = await browser.newContext();
  const hostPage = await hostContext.newPage();

  await hostPage.goto("/");
  await expect(
    hostPage.getByText(/New gatherings are being planned|spots left|places left|Gathering full/).first(),
  ).toBeVisible({ timeout: 30_000 });
  await hostPage.screenshot({ path: "test-results/screenshots/landing-desktop.png", fullPage: true });
  await expect(hostPage.getByRole("heading", { name: /Find your people/ })).toBeVisible();

  await signUp(hostPage, host);
  await hostPage.reload();
  await expect(hostPage.getByRole("link", { name: /Host a gathering/ }).first()).toBeVisible();

  await createGathering(hostPage, { title: mainTitle, capacity: "2" });
  await signOut(hostPage);

  const participantContext: BrowserContext = await browser.newContext();
  const participantPage = await participantContext.newPage();
  await signUp(participantPage, participant);
  await participantPage.goto("/discover?mapboxTestMode=1");
  await participantPage.getByLabel("Search gatherings").fill(mainTitle);
  await participantPage.getByRole("button", { name: "Map View" }).click();
  await expect(participantPage.getByTestId("gathering-map")).toHaveAttribute("data-map-status", "ready", {
    timeout: 30_000,
  });
  await participantPage.getByRole("button", { name: new RegExp(`Show ${mainTitle}`) }).click();
  await expect(participantPage.getByTestId("selected-gathering-preview")).toContainText(mainTitle);
  await expect(participantPage.getByTestId("selected-gathering-preview").getByRole("link", { name: /View gathering/ })).toBeVisible();
  await participantPage.screenshot({ path: "test-results/screenshots/map-discovery-desktop.png", fullPage: true });
  await participantPage.goto("/discover");
  await participantPage.getByLabel("Search gatherings").fill(mainTitle);
  await participantPage.getByRole("link", { name: /View gathering/ }).first().click();
  await expect(participantPage).toHaveURL(/\/gatherings\//);
  await expect(participantPage.getByRole("heading", { name: mainTitle })).toBeVisible();
  await participantPage.screenshot({ path: "test-results/screenshots/details-desktop.png", fullPage: true });
  await participantPage.getByRole("button", { name: "Request to join" }).click();
  await expect(participantPage.getByText("Request sent")).toBeVisible();
  await expect(participantPage.getByText("Status", { exact: true })).toBeVisible();
  await signOut(participantPage);

  const contenderContext: BrowserContext = await browser.newContext();
  const contenderPage = await contenderContext.newPage();
  await signUp(contenderPage, contender);
  await contenderPage.goto("/discover");
  await contenderPage.getByLabel("Search gatherings").fill(mainTitle);
  await contenderPage.getByRole("link", { name: /View gathering/ }).first().click();
  await contenderPage.getByRole("button", { name: "Request to join" }).click();
  await expect(contenderPage.getByText("Request sent")).toBeVisible();

  await signIn(hostPage, host);
  await hostPage.goto("/hosting");
  await expect(hostPage.getByText(mainTitle).first()).toBeVisible();
  await hostPage.screenshot({ path: "test-results/screenshots/hosting-desktop.png", fullPage: true });

  const approveButtons = hostPage.getByRole("button", { name: "Approve", exact: true });
  await expect(approveButtons).toHaveCount(2);
  await approveButtons.first().click();
  await expect(hostPage.getByText("Place confirmed").first()).toBeVisible();
  await hostPage.getByRole("button", { name: "Decline", exact: true }).first().click();
  await expect(hostPage.getByText("Request declined").first()).toBeVisible();

  await createGathering(hostPage, { title: cancelTitle });
  const cancelGatheringButton = hostPage.getByRole("button", { name: new RegExp(cancelTitle) });
  await expect(cancelGatheringButton).toBeVisible();
  await cancelGatheringButton.click({ force: true });
  await hostPage.getByRole("button", { name: "Cancel gathering" }).click();
  await expect(hostPage.getByRole("heading", { name: "Cancel this gathering?" })).toBeVisible();
  await hostPage.getByRole("button", { name: "Cancel gathering" }).last().click();
  await expect(hostPage.getByText("Cancelled").first()).toBeVisible();

  await signIn(participantPage, participant);
  await participantPage.goto("/my-gatherings");
  await expect(participantPage.getByText(mainTitle)).toBeVisible();
  await expect(participantPage.getByText("Approved").first()).toBeVisible();
  await expect(participantPage.getByText("Your place is confirmed")).toBeVisible();
  await participantPage.screenshot({ path: "test-results/screenshots/my-gatherings-desktop.png", fullPage: true });

  await participantPage.goto("/profile");
  await participantPage.getByRole("button", { name: "Edit profile" }).click();
  const profileDisplayName = participantPage.getByLabel("Display name");
  if (!(await profileDisplayName.inputValue())) {
    await profileDisplayName.fill("E2E participant");
  }
  await participantPage.getByLabel("City").fill("Manchester");
  await participantPage.getByRole("button", { name: "Save profile" }).click();
  await expect(participantPage.getByText("Profile saved.")).toBeVisible();
  await expect(participantPage.getByText("Manchester").first()).toBeVisible();
  await participantPage.screenshot({ path: "test-results/screenshots/profile-desktop.png", fullPage: true });

  await participantPage.goto("/discover");
  await expect(participantPage.getByRole("link", { name: /View gathering/ }).first()).toBeVisible();
  await participantPage.screenshot({ path: "test-results/screenshots/discover-desktop.png", fullPage: true });

  const mobileContext: BrowserContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const mobilePage = await mobileContext.newPage();
  await mobilePage.goto("/discover");
  await expect(mobilePage.getByRole("heading", { name: "Discover", exact: true })).toBeVisible();
  await expect(mobilePage.getByRole("link", { name: /View gathering/ }).first()).toBeVisible();
  await mobilePage.screenshot({ path: "test-results/screenshots/discover-mobile.png", fullPage: true });

  await hostContext.close();
  await participantContext.close();
  await contenderContext.close();
  await mobileContext.close();
});
