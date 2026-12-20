# Mapbox discovery integration

## Investigation findings (before changes)

- Discover (`frontend/src/app/discover/page.tsx`) had a **static placeholder** for Map View: clicking “Map View” showed “Map visualization is not active yet.” The list, filters (search, category, date, city, spots-only), featured card, empty state, and error state were functional against `GET /gatherings`.
- Gatherings had **no coordinates anywhere**: backend `Gathering` (`src/types.ts`), validation (`src/validation.ts`), DynamoDB mapping (`src/repository.ts`, `toGathering`), public serialiser (`src/app.ts`, `publicGathering`), frontend types/API, seed data, and the create form all lacked longitude/latitude.
- Auth/session (Cognito in `frontend/src/lib/session.ts`, `RequireAuth`, `returnUrl`) and the host→participant workflow (`frontend/e2e/workflow.spec.ts`, `frontend/e2e/auth.spec.ts`) already worked against LocalStack.
- Baseline before changes: backend `npm test` 61 passed. Root `npm run typecheck` already failed with 8 pre-existing errors in untouched files (`frontend/src/lib/session.ts` window references pulled in via `test/auth-session.test.ts`, and one overload error in `test/images.test.ts`); frontend typecheck passed.

## Mapbox integration

- `mapbox-gl` v3 installed in `frontend/package.json`; the map is loaded **client-side only** via `next/dynamic(..., { ssr: false })` in `frontend/src/app/discover/page.tsx`, using the ESM entry point and `mapbox-gl/dist/mapbox-gl.css`. The component is `frontend/src/components/gathering-map.tsx`; it cleans up the map, markers, popups, and listeners on unmount.
- Public token: `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN` (see `frontend/.env.example`). No token is committed, and only a public (`pk.…`) token belongs in this variable — never a secret token. Use a URL-restricted token for the deployed origin.
- **Missing token:** Map View shows a deliberate “Map is not configured yet” panel (`data-map-status="missing-token"`); the gathering list below keeps working. Map load errors show an inline alert with the same fallback. Gatherings without coordinates are excluded from markers and counted in a note (“shown in the list only”).
- Map behaviour: centred/fitted to the currently visible (filtered) gatherings with valid coordinates (never hard-coded to London), branded markers synchronised both ways with the cards in Map View (marker click highlights the card and shows a preview with title, date, venue/area and a “View gathering” link; card click selects and flies to the marker), Mapbox popup on marker selection, navigation controls, pan/zoom, responsive heights (320px mobile / 420px / 500px desktop). Map styles are loaded from `mapbox://styles/mapbox/streets-v12`; no geolocation, routing/directions, or other paid services are used.

## Coordinates: storage and validation

- Optional `longitude`/`latitude` on the gathering (backward-compatible: existing records without them still load and simply have no marker). Backend validation accepts both-or-neither, longitude −180…180, latitude −90…90; partial or out-of-range pairs return `400 VALIDATION_ERROR`. The DynamoDB mapper and the public serialiser pass the fields through only when present, and never expose `hostId`.
- Seed gatherings: coordinates are the **postcode centroids from postcodes.io** (public OpenStreetMap/OS-derived data) for each venue’s published postcode, retrieved 2026-12-20 — e.g. Kaffeine W1W 7QJ → −0.140333, 51.518473. They are venue-postcode coordinates, not invented neighbourhood guesses. `scripts/seed.ts` sends them through the public API, generated at seed time as before; re-running seed skips existing gatherings (title/venue/activity matching), so user-created gatherings are never overwritten. `npm run seed:clear` still cancels only recorded seed gatherings.
- Hosts creating a gathering may enter the public venue’s longitude/latitude (optional pair, same validation in the form and the API) copied from the venue’s public map pin; leaving both blank keeps the gathering list-only. Only public venues — the form already forbids residential addresses in guidance text. (A future geocoding autocomplete could replace manual entry; no paid service was added.)

## Testing

- Deterministic map tests use Mapbox `testMode` (`NEXT_PUBLIC_MAPBOX_TEST_MODE=1`, or `?mapboxTestMode=1` on `/discover` for a single run): no token or live tiles required, while marker creation, selection sync, fit-to-data, and popup logic run through the real Mapbox GL API. `frontend/e2e/map-discovery.spec.ts` intercepts the gatherings API with fixtures and covers: marker/card synchronisation + preview link, filters updating both list and map, search/empty state, missing-token configuration state, API failure state, signed-out join redirect with `returnUrl`, missing-coordinate handling, and a 390px mobile viewport (including a no-horizontal-overflow assertion). The existing `workflow.spec.ts` real-backend journey now also fills coordinates on create and asserts the created gathering’s marker/preview in Map View.
- **Real Mapbox rendering was not verified**: no public token is available in this environment (`NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN` unset). Provide a URL-restricted public token, rebuild the frontend, and open `/discover` → Map View to verify live tiles; `data-map-test-mode="false"` and `data-map-status="ready"` on the map container confirm the live path.

## Verification (this machine)

See the task report for the full command list and results. LocalStack Pro’s licence session had expired during this work (`Agent session not found or expired`), so the full real-backend Playwright workflow and the deployed-form E2E could not be re-run end-to-end; they require a refreshed LocalStack login (`lstk login` / Docker image with a valid `LOCALSTACK_AUTH_TOKEN`), then `npm run localstack:deploy`, `npm run seed`, and `cd frontend && npm run test:e2e`.
