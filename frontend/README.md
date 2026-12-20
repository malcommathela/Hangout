# Holiday Hangout Frontend

Next.js + TypeScript implementation of the **Holiday Hangout** design. The visual system now follows the **OJO redesign “Holiday Hangout UI/U”** (see [`docs/ojo-redesign.md`](../docs/ojo-redesign.md) for provenance and adaptations): warm cream canvas `#FAF7F2`, ink `#1C1510`, terracotta primary `#C4522A`, muted `#8A7F77`, stone `#F0EBE3`, Playfair Display display type + Inter UI. It originally implemented the Figma design (Fraunces + sage/forest palette). All previously shipped photography was removed in the 2026-12-19 provenance audit (see [`docs/image-licenses.md`](../docs/image-licenses.md)); `public/images/` contains the brand mark plus four photographs bundled under verified Creative Commons licences (recorded in `docs/image-manifest.json`), and gatherings without an approved photograph render the brand mark as a fallback. UI components are shadcn/ui (Base UI preset, customized with these tokens) and icons are Hugeicons (`@hugeicons/react` + `@hugeicons/core-free-icons`) throughout — no Lucide or other icon sets.

Verified screenshots (Playwright, against LocalStack): [`docs/screenshots/`](../docs/screenshots/) at the repository root.

## Screens

| Route | Figma source | Backend |
| --- | --- | --- |
| `/` | OJO landing (hero collage, ticker, Why, How it works, host CTA) | Live examples from `GET /gatherings` |
| `/sign-up` | OJO 3-step wizard (Account → Interests → Location) | Cognito SignUp → profile `POST /profile` |
| `/sign-in` | OJO sign-in card + forgot-password flow | Cognito `USER_PASSWORD_AUTH` / password reset |
| `/discover` | Discover (3:6) + Filtered/Empty/Loading/Location variants | `GET /gatherings?city&activityType&from` |
| `/gatherings/[id]` | Gathering details (3:12) + Pending/Approved/Declined | `GET /gatherings/{id}`, `POST …/participations`, `GET /my-participations` |
| `/create` | OJO-style wizard: About → Date & place → Capacity & review | `POST /gatherings` |
| `/hosting` | Hosting dashboard + Approve/Decline/Cancel states | `GET …/participations`, approve/decline/cancel endpoints |
| `/my-gatherings` | Upcoming / Past tabs | `GET /my-participations` + hosted list (see notes) |
| `/profile` | Profile (3:29) + Edit/Saved | `GET/POST/PATCH /profile` |

Every state variant in Figma is implemented as a live state (loading skeletons, empty and error panels, pending/approved/declined/cancelled badges, validation errors, confirm-cancellation dialog, saved-profile confirmation). Mobile layouts follow the Responsive Exploration frames.

## Documented decisions where the API/Figma don't fully align

- **OJO items the API can't support yet** (documented in [`docs/ojo-redesign.md`](../docs/ojo-redesign.md)): photo upload in Create, Saved tab in My Gatherings, profile stats/reviews, and social sign-in were not faked — they're omitted until backend support exists. The Discover map toggle is now implemented with Mapbox (see `docs/mapbox-discovery.md`); it needs `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN` for live tiles and falls back to the list without one.
- **Password field** added to Sign up; Cognito requires a password. A confirmation-code step appears only when Cognito reports the user unconfirmed.
- **Host identity**: public gathering responses deliberately omit host identity, and there is no endpoint to fetch another user's profile or list "gatherings I host." Therefore: details/hosting cards say "Hosted by a neighbor" (never inventing a name), and hosted gatherings are tracked in this browser's localStorage (`hh.hosted.v1`, recorded when you create a gathering) plus a best-effort probe of open gatherings via the host-only participations endpoint. This keeps the existing backend unchanged.
- **Participant names** on hosting request cards: the API returns user IDs only (privacy by design), so cards show "A neighbor" with the request date.
- **Search text** on Discover filters fetched results client-side; the API supports city/activity/date server-side.
- **Placeholder avatar**: the header/profile show the signed-in user's initial in a coloured circle (no avatar support in the API); the former Figma portrait assets were removed as unverified photography.
- **Protected routes**: `/create`, `/hosting`, `/my-gatherings` and `/profile` redirect unauthenticated visitors to `/sign-in?returnUrl=…` and return them to the original URL after sign-in; authenticated users visiting `/sign-in`/`/sign-up` are redirected away. Sessions are restored (and refreshed via Cognito when expired) before `ready`, so protected content never flashes. This is client-side UX only — the API's Cognito authorizer remains the security boundary.
- **Sign out** lives on the Profile page (Figma header shows avatar only).

## Run against LocalStack (no real AWS)

1. Start the backend locally (see [`docs/localstack.md`](../docs/localstack.md) — including the `lstk start` port-4548 workaround on this machine and the required CORS allowance):

   ```bash
   docker run -d --name localstack-hangout -p 4566:4566 \
     -e LOCALSTACK_AUTH_TOKEN=<your-token> \
     -e EXTRA_CORS_ALLOWED_ORIGINS=http://localhost:3000 \
     -v hangout-ls-volume:/var/lib/localstack \
     -v //var/run/docker.sock:/var/run/docker.sock \
     localstack/localstack-pro:latest
   npm run localstack:bootstrap   # from repo root
   npm run localstack:deploy
   ```

   `EXTRA_CORS_ALLOWED_ORIGINS=http://localhost:3000` is required: LocalStack blocks browser-originated Cognito calls by default (its log names this exact setting). Without the emulator running, the app shows "Could not reach the Holiday Hangout API. Is LocalStack running?" — it never silently falls back to mocks.

2. Copy `frontend/.env.example` to `frontend/.env.local` and fill in the stack outputs (`ApiUrl`, `UserPoolId`, `UserPoolClientId`) from the deploy. All URLs are environment-driven (`NEXT_PUBLIC_*`); no values are hardcoded in source (the LocalStack defaults in `src/lib/config.ts` are fallback placeholders only).

Map View on Discover uses Mapbox GL JS (`mapbox-gl`, loaded client-side only). Set a URL-restricted public token as `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN` in `frontend/.env.local` (see `frontend/.env.example`); without it, Map View shows a “not configured yet” panel and the list keeps working. For deterministic tests without a token or live tiles, append `?mapboxTestMode=1` to `/discover` (Mapbox `testMode`). Details, coordinate sourcing, and validation: [`docs/mapbox-discovery.md`](../docs/mapbox-discovery.md).

3. Run the frontend:

   ```bash
   cd frontend
   npm install
   npm run dev        # http://localhost:3000
   ```

For real AWS later, set the same `NEXT_PUBLIC_*` variables to the deployed API/Cognito values (leave `NEXT_PUBLIC_COGNITO_ENDPOINT` unset) — no code changes needed. Note the browser then needs a credential-less Cognito client configuration from your deployment setup; locally, dummy `test` credentials are used only when the endpoint is a local one.

## Verification

```bash
npm run lint
npm run typecheck
npm run build
npm run test:e2e     # Playwright against the LocalStack backend (starts `next start` if needed)
```

The Playwright workflow (`e2e/workflow.spec.ts`) registers extracted users through the real Cognito confirmation flow (reading the locally delivered code from LocalStack logs), creates a gathering as host, requests to join as two participants, approves one and declines the other, cancels a second gathering via the confirmation dialog, edits a profile, and checks the participant's confirmed attendance — at desktop (1440) and mobile (390) viewports, with screenshots under `test-results/screenshots/`.

Backend tests remain at the repository root (`npm test`) and are unaffected.
