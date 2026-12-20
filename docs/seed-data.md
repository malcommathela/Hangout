# London seed data

Realistic demo gatherings served by the existing backend and stored in LocalStack DynamoDB — seeded through the public API (no direct database writes, no mocked responses).

## What gets seeded

- **16 unique London gatherings** (`scripts/seed-data.ts`), each with a distinct venue, activity pairing and title: slow coffee in Fitzrovia, a long-table dinner in Vauxhall, board games in Borough, park walks in Hyde Park, Hampstead Heath and Greenwich Park, Tate Modern / Natural History Museum / British Museum visits, a Piccadilly book club, a Marylebone poetry evening, a Leake Street photography walk, a Regent's Park sketch crawl, a Spitalfields lunch club, a new-to-London coffee in Covent Garden, and a community litter-pick in Victoria Park.
- **Duplicates removed in this revision:** the second board-game evening (Draughts Waterloo), the St James's Park walk, the Southbank winter-market walk and the Victoria Park Sunday wander were dropped — they repeated activities, venues or near-identical descriptions of gatherings already in the set (Victoria Park previously appeared twice, and the Draughts/Leake Street address was shared by two gatherings). Natural History Museum and British Museum visits and the sketch crawl keep the culture mix diverse without repeating a venue.
- **Venues are real public places** (Kaffeine, Bonnington Café, Bad Moon Cafe, Tate Modern, Natural History Museum, British Museum, Waterstones Piccadilly, Daunt Books, Spitalfields Market, plus named Royal Parks / public spaces) at their published addresses. Nothing implies any venue partnered with, approved, or reserved for Holiday Hangout — meetups are informal public-space gatherings and guests pay for their own food/drink.
- **Coordinates:** every seed gathering carries `longitude`/`latitude` (in `scripts/seed-data.ts`, sent through the API by `scripts/seed.ts`) taken from the venue postcode centroid published by postcodes.io (retrieved 2026-12-20; see [`docs/mapbox-discovery.md`](mapbox-discovery.md)). They place gatherings on the Discover map; gatherings without coordinates simply show in the list only.
- **Dates are computed at seed time** in Europe/London (`londonIso(daysAhead, "HH:MM")` in `scripts/seed-data.ts`), always in the future, spread over the next two weeks — nothing hard-coded goes stale.
- **Capacity** 4–8 per gathering; all start `OPEN` with available places (one seeded approval fills a place in the board-games gathering, so cards show realistic remaining capacity).
- **Photographs:** every seed gathering carries an explicit `imageAssetId` naming its own approved photograph (`approved-…`: four Creative Commons, twelve Pexels-licensed; see [`docs/image-licenses.md`](image-licenses.md)). Never point `imageAssetId` at an asset that is not approved in `docs/image-manifest.json`; unapproved or missing ids render the branded fallback.
- **Demo hosts** (5) plus one demo participant, provisioned in the local Cognito pool with profiles consistent with the existing schema. Seeded participation: the participant has two pending requests and one host-approved request, so Hosting/My gatherings look alive immediately.

## Demo accounts (local only)

| Email | Role |
| --- | --- |
| `sofia.bennett@seed.hangout.local` | Host |
| `priya.shah@seed.hangout.local` | Host |
| `sam.okafor@seed.hangout.local` | Host |
| `maya.patel@seed.hangout.local` | Host |
| `alex.chen@seed.hangout.local` | Host |
| `jamie.reyes@seed.hangout.local` | Participant |

Password: `Hangout1!` (local emulator only; override with `SEED_PASSWORD`). These accounts exist only in your local Cognito emulator — never in real AWS. Don't reuse this password anywhere real.

## Run it

Prereqs: LocalStack running with the stack deployed (see [`frontend/README.md`](../frontend/README.md) / [`docs/localstack.md`](localstack.md)), `EXTRA_CORS_ALLOWED_ORIGINS` set if you also use the browser.

```powershell
$env:API_URL="http://<api-id>.execute-api.localhost.localstack.cloud:4566"   # ApiUrl stack output
$env:USER_POOL_ID="<UserPoolId output>"
$env:USER_POOL_CLIENT_ID="<UserPoolClientId output>"
$env:AWS_ENDPOINT_URL="http://localhost:4566"
npm run seed
```

The script **refuses to run against anything that isn't a local endpoint** (API URL and endpoint must contain `localhost` / `localstack` / `4566`), so it cannot seed real AWS by accident.

## Idempotency and reset

- Running `npm run seed` again creates **0 duplicates**: gatherings are skipped when their tracked state entry exists or when `isDuplicateSeedGathering` matches an existing gathering by normalised title, by (title, venue, activity) key, or by same-venue near-identical title. Duplicate participation requests are tolerated.
- `npm run seed:clear` cancels **only** the gatherings recorded in `.seed-state.json` (user-created gatherings are preserved), then removes the state file. Demo users are left in place (delete them in Cognito if you want them gone). Run `npm run seed` afterwards to restore the full demo set.

## Adding another city later

1. Add venues with verified addresses and write gatherings in `scripts/seed-data.ts` (same fields, including a unique `imageAssetId` slot; `city` is sent to the API, `neighbourhood` is documentation/description context).
2. Keep capacities 3–8, keep `londonIso`-style runtime-relative dates (generalise the timezone helper per city), and give titles unique names so idempotency keeps working.
3. Add photography only through the Pinterest provenance process in [`docs/image-licenses.md`](image-licenses.md): record the pin, creator and verified permission in `docs/image-manifest.json` before bundling any file, then assign its asset id to the gathering.

## Tests

`test/seed-data.test.ts` (root `npm test`) covers: 15–20 unique titles, no exact/near-duplicate gatherings (venue+activity and description uniqueness), valid host references, capacities 3–8, London venue addresses, activity/neighbourhood coverage, unique well-formed image slots, duplicate-detection behaviour matching the seed command, future dates, and Europe/London winter/summer UTC conversion. `test/images.test.ts` covers manifest provenance, bundled-file hashes and per-gathering assignments.
