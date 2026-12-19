# London seed data

Realistic demo gatherings served by the existing backend and stored in LocalStack DynamoDB — seeded through the public API (no direct database writes, no mocked responses, no schema changes).

## What gets seeded

- **18 London gatherings** (`scripts/seed-data.ts`): coffee meetups, a winter supper, board-game evenings, lunches, winter walks, gallery/museum visits, a photography walk, book/poetry gatherings, new-to-London socials and a community litter-pick — across Fitzrovia, Vauxhall, Borough, Waterloo, Westminster, Camden, Hampstead, Greenwich, Hackney and Covent Garden.
- **Venues are real public places** whose addresses were verified against the venues' own websites (Kaffeine, Bonnington Café, Bad Moon Cafe Borough, Draughts Waterloo, Waterstones Piccadilly, Daunt Books Marylebone, Tate Modern, plus named Royal Parks / public spaces). Nothing implies any venue partnered with, approved, or reserved for Holiday Hangout — meetups are informal public-space gatherings and guests pay for their own food/drink.
- **Dates are computed at seed time** in Europe/London (`londonIso(daysAhead, "HH:MM")` in `scripts/seed-data.ts`), always in the future, spread over the next two weeks — nothing hard-coded goes stale.
- **Capacity** 3–8 per gathering; all start `OPEN` with available places (one seeded approval fills a place in the board-games gathering, so cards show realistic remaining capacity).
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

- Running `npm run seed` again creates **0 duplicates**: existing gathering titles (from discovery) and tracked IDs (`.seed-state.json`, gitignored) are skipped, and duplicate participation requests are tolerated.
- `npm run seed:clear` cancels **only** the gatherings recorded in `.seed-state.json` (user-created gatherings are preserved), then removes the state file. Demo users are left in place (delete them in Cognito if you want them gone). Run `npm run seed` afterwards to restore the full demo set — the clear→reseed cycle is verified.
- Cancelled seed gatherings disappear from discovery (existing API behaviour).

## Adding another city later

1. Add venues with verified addresses and write gatherings in `scripts/seed-data.ts` (same fields; `city` is sent to the API, `neighbourhood` is documentation/description context).
2. Keep capacities 3–8, keep `londonIso`-style runtime-relative dates (generalise the timezone helper per city), and give titles unique names so idempotency keeps working.
3. Add photography to `frontend/public/images/seed/` with licence records in [`docs/image-licenses.md`](image-licenses.md), and a keyword rule in `frontend/src/lib/format.ts` (`imageForActivity`) so cards pick it up.

## Tests

`test/seed-data.test.ts` (root `npm test`) covers: 15–20 unique titles, valid host references, capacities 3–8, London venue addresses, activity/neighbourhood coverage, future dates, and Europe/London winter/summer UTC conversion.
