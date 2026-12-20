import { expect, test, type Page, type Route } from "@playwright/test";

interface FixtureGathering {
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
  confirmedCount: number;
  status: string;
  createdAt: string;
  updatedAt: string;
}

function future(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

const fixtures: FixtureGathering[] = [
  {
    gatheringId: "g-coffee",
    title: "Slow coffee in Fitzrovia",
    description: "A relaxed morning coffee.",
    activityType: "Coffee",
    venueName: "Kaffeine",
    venueAddress: "66 Great Titchfield St, London W1W 7QJ",
    city: "London",
    longitude: -0.140333,
    latitude: 51.518473,
    startTime: future(2),
    capacity: 6,
    confirmedCount: 1,
    status: "OPEN",
    createdAt: future(-1),
    updatedAt: future(-1),
  },
  {
    gatheringId: "g-dinner",
    title: "Long-table dinner at Bonnington Café",
    description: "A small dinner club in Vauxhall.",
    activityType: "Food & drink",
    venueName: "Bonnington Café",
    venueAddress: "11 Vauxhall Grove, London SW8 1TD",
    city: "London",
    longitude: -0.120095,
    latitude: 51.484895,
    startTime: future(4),
    capacity: 8,
    confirmedCount: 2,
    status: "OPEN",
    createdAt: future(-1),
    updatedAt: future(-1),
  },
  {
    gatheringId: "g-games",
    title: "Board games after work in Borough",
    description: "Friendly gateway games in Borough.",
    activityType: "Games",
    venueName: "Bad Moon Cafe",
    venueAddress: "159A Great Dover Street, London SE1 4GZ",
    city: "London",
    longitude: -0.088639,
    latitude: 51.496913,
    startTime: future(3),
    capacity: 6,
    confirmedCount: 0,
    status: "OPEN",
    createdAt: future(-1),
    updatedAt: future(-1),
  },
  {
    gatheringId: "g-no-coords",
    title: "Coffee without a map pin",
    description: "A gathering created before coordinates existed.",
    activityType: "Coffee",
    venueName: "Neighbourhood Café",
    venueAddress: "1 Street, London",
    city: "London",
    startTime: future(5),
    capacity: 6,
    confirmedCount: 0,
    status: "OPEN",
    createdAt: future(-1),
    updatedAt: future(-1),
  },
];

async function installApi(
  page: Page,
  handler: (route: Route) => Promise<void>,
): Promise<void> {
  await page.route(/\/gatherings/, async (route) => {
    const url = new URL(route.request().url());
    const isApiHost =
      url.hostname.includes("execute-api") || url.hostname.includes("localstack.cloud");
    if (!isApiHost) {
      await route.continue();
      return;
    }
    await handler(route);
  });
}

async function installListApi(page: Page): Promise<void> {
  await installApi(page, async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    if (path.endsWith("/gatherings") && route.request().method() === "GET") {
      const city = url.searchParams.get("city")?.toLowerCase();
      const activityType = url.searchParams.get("activityType")?.toLowerCase();
      const items = fixtures.filter(
        (g) =>
          (!city || g.city.toLowerCase() === city) &&
          (!activityType || g.activityType.toLowerCase() === activityType),
      );
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ gatherings: items }),
      });
      return;
    }
    const detail = path.match(/\/gatherings\/([^/]+)$/);
    if (detail && route.request().method() === "GET") {
      const gathering = fixtures.find((g) => g.gatheringId === decodeURIComponent(detail[1]));
      if (gathering) {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ gathering }),
        });
      } else {
        await route.fulfill({
          status: 404,
          contentType: "application/json",
          body: JSON.stringify({
            error: { code: "GATHERING_NOT_FOUND", message: "Gathering not found" },
          }),
        });
      }
      return;
    }
    await route.fulfill({
      status: 404,
      contentType: "application/json",
      body: JSON.stringify({ error: { code: "NOT_FOUND", message: "Route not found" } }),
    });
  });
}

async function openMapView(page: Page): Promise<void> {
  await page.goto("/discover?mapboxTestMode=1");
  await expect(page.getByRole("heading", { name: "Discover", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Map View" }).click();
  await expect(page.getByTestId("gathering-map")).toHaveAttribute("data-map-status", "ready", {
    timeout: 20_000,
  });
}

test("map markers and cards represent the same API data and stay in sync", async ({ page }) => {
  await installListApi(page);
  await openMapView(page);
  await expect(page.getByTestId("gathering-map")).toHaveAttribute("data-marker-count", "3");
  await expect(page.getByTestId("map-marker-g-coffee")).toBeVisible();
  await expect(page.getByTestId("map-marker-g-dinner")).toBeVisible();
  await expect(page.getByTestId("map-marker-g-games")).toBeVisible();
  await expect(page.getByTestId("map-marker-g-no-coords")).toHaveCount(0);
  await expect(page.getByTestId("map-missing-coordinates-note")).toContainText("1 gathering without a map location");

  await page.getByTestId("map-marker-g-dinner").click();
  const preview = page.getByTestId("selected-gathering-preview");
  await expect(preview).toContainText("Long-table dinner at Bonnington Café");
  await expect(preview).toContainText("Bonnington Café");
  await expect(preview).toContainText("London");
  await expect(preview.getByRole("link", { name: /View gathering/ })).toHaveAttribute(
    "href",
    "/gatherings/g-dinner",
  );
  await expect(page.locator('a[data-gathering-id="g-dinner"]')).toHaveAttribute("data-selected", "true");
  await expect(page.getByTestId("map-marker-g-dinner")).toHaveAttribute("data-selected", "true");

  await page.locator('a[data-gathering-id="g-coffee"]').click();
  await expect(page.getByTestId("selected-gathering-preview")).toContainText("Slow coffee in Fitzrovia");
  await expect(page.getByTestId("map-marker-g-coffee")).toHaveAttribute("data-selected", "true");
  await page.screenshot({ path: "test-results/screenshots/map-sync-desktop.png", fullPage: true });
});

test("discovery filters update both the list and the map", async ({ page }) => {
  await installListApi(page);
  await openMapView(page);
  await page.getByRole("button", { name: "Games", exact: true }).click();
  await expect(page.getByTestId("gathering-map")).toHaveAttribute("data-marker-count", "1", {
    timeout: 20_000,
  });
  await expect(page.getByTestId("map-marker-g-games")).toBeVisible();
  await expect(page.locator('a[data-gathering-id="g-coffee"]')).toHaveCount(0);
});

test("search and empty results behave in map view", async ({ page }) => {
  await installListApi(page);
  await page.goto("/discover?mapboxTestMode=1");
  await page.getByLabel("Search gatherings").fill("no-such-gathering-xyz");
  await expect(page.getByRole("heading", { name: "No gatherings found" })).toBeVisible();
  await page.getByRole("button", { name: "Clear All Filters" }).click();
  await expect(page.getByRole("heading", { name: "Discover", exact: true })).toBeVisible();
});

test("missing Mapbox token shows a deliberate configuration state and keeps the list", async ({ page }) => {
  await installListApi(page);
  await page.goto("/discover");
  await page.getByRole("button", { name: "Map View" }).click();
  await expect(page.getByTestId("gathering-map")).toHaveAttribute("data-map-status", "missing-token", {
    timeout: 20_000,
  });
  await expect(page.getByText("Map is not configured yet")).toBeVisible();
  await expect(page.locator('a[data-gathering-id="g-coffee"]')).toBeVisible();
});

test("API failure shows an error state instead of a blank page", async ({ page }) => {
  await installApi(page, async (route) => {
    await route.fulfill({
      status: 500,
      contentType: "application/json",
      body: JSON.stringify({
        error: { code: "INTERNAL_ERROR", message: "Discovery is unavailable" },
      }),
    });
  });
  await page.goto("/discover");
  await expect(page.getByRole("heading", { name: "We couldn't load gatherings." })).toBeVisible();
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
});

test("signed-out visitor is sent to sign-in with the gathering as return destination", async ({ page }) => {
  await installListApi(page);
  await page.goto("/gatherings/g-coffee");
  await expect(page.getByRole("heading", { name: "Slow coffee in Fitzrovia" })).toBeVisible();
  await expect(page.getByText("Kaffeine")).toBeVisible();
  await page.getByRole("link", { name: "Sign in to request a place" }).click();
  await expect(page).toHaveURL(/\/sign-in\?returnUrl=%2Fgatherings%2Fg-coffee/);
  await expect(page.getByRole("heading", { name: "Good to see you." })).toBeVisible();
});

test("map view stays usable at a mobile viewport", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await installListApi(page);
  await openMapView(page);
  await expect(page.getByTestId("map-marker-g-coffee")).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
  await page.getByTestId("map-marker-g-games").tap();
  await expect(page.getByTestId("selected-gathering-preview")).toContainText("Board games after work in Borough");
  await page.screenshot({ path: "test-results/screenshots/map-sync-mobile.png", fullPage: true });
  await context.close();
});
