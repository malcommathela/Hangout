# OJO redesign (“Holiday Hangout UI/U”) — applied design

The frontend design was revamped from the OJO project **Holiday Hangout UI/U** (`a4d4d03c-5e6a-4601-b67b-617cf4388f2e`, https://ojo.art/p/a4d4d03c-5e6a-4601-b67b-617cf4388f2e), replacing the earlier Figma-derived theme.

## How the design was obtained (CLI/API only, per OJO policy)

- `ojo project list` located the project; `ojo screen` returned the official preview render. Exact palette values were sampled from that render (background `#FAF7F2`, ink `#1C1510`, primary `#C4522A`).
- `ojo workspace sync` currently fails on Windows in `@touchine-ai/ojo` 2.0.6 (`spawn /usr/bin/unzip ENOENT`, retried) — so editable OJO source could not be downloaded here. Instead, the project's own agent supplied a full implementation spec via `ojo chat` + `ojo chat history` (screens, hex palette, Playfair Display/Inter type scale, button/card/badge/input styles, spacing, radii, motion), which this revamp follows. Re-running sync once the CLI Windows unzip issue is fixed would allow a source-level diff.
- No browser automation was used for OJO access.

## What changed in the app

- **Tokens**: canvas `#FAF7F2`, ink `#1C1510`, primary terracotta `#C4522A` (hover `#A8441F`), muted surface `#F0EBE3`, muted text `#8A7F77`, amber `#E8A44A`, success tint `#6B8F71`-derived. Mapped onto the shadcn CSS variables and Tailwind theme colors (`forest` token now carries the terracotta primary, so every existing primary action restyles consistently).
- **Typography**: Playfair Display 700–900 for display/headings (`.font-display` defaults to 800), Inter for UI/body.
- **Header**: transparent-over-canvas → white on scroll, serif wordmark, plain links (Discover / How it works / Host / Sign in), orange pill **Join** (signed out) — matching the OJO preview.
- **Landing**: “Find your people. Feel at home.” hero with orange/outline pill CTAs, tilted white-bordered photo collage, live pill **ticker** of upcoming gatherings (real API data), gathering previews, Why Holiday Hangout (Belonging / Friendship / Human connection), 4-step **How it works** (Discover → Request to join → Host approves → Meet), and a full-bleed terracotta host CTA.
- **Cards/badges**: white 12px cards, 1px warm borders, soft shadows and hover lift; status badges as soft tints (pending amber-cream, approved sage, open/declined blush, cancelled stone).
- **Sign up**: 3-step wizard (Account → Interests toggle pills → Location) with progress segments — interests/city map to the existing profile API.
- **Sign in**: 440px card, full-width primary CTA, working **Forgot password?** flow (Cognito reset code + new password).
- **Create gathering**: 3-step wizard (About → Date & place → Capacity & review) with review summary.
- **My gatherings**: Upcoming / Past tabs over the existing hosted + requested data.
- All other screens (Discover, Details, Hosting, Profile) inherit the new system (buttons, inputs with terracotta focus, badges, headings).

## Round 2: all screens explored (per-screen spec from the OJO agent)

A follow-up `ojo chat` request retrieved source-level per-screen layouts for all 9 pages. Corrections and additions applied from it:

- **Ticker**: the OJO ticker is a manually scrollable row with the scrollbar hidden (`overflow-x-auto` + `::-webkit-scrollbar{display:none}`), **not** an auto-scrolling marquee — implemented exactly that (the visible scrollbar in the first revamp was reported as an error and is gone).
- **Why Holiday Hangout?** now matches the OJO layout/copy: centered heading, the “antidote to loneliness” subtext, and Belonging / Friendship / Human Connection with tinted icon squares.
- **Section order**: Why → How it works (surface cards, numbered circles) → Live in London (4-col previews) → Host Promotion (“Open your doors. Grow your community.” with checklist) → terracotta final CTA (“Ready to find your people?”).
- **Discover**: left filter sidebar (Categories, When, City, Spots-available-only toggle; mobile collapsible panel), 6-skeleton loading grid, spec empty state.
- **Details**: category + status badges, “About your host” card, **Add to Calendar** for approved guests (real `.ics` download generated client-side), and “More gatherings you might like” related row.
- **Hosting**: Active/Past underline tabs, horizontal gathering rows with thumbnails and pulsing pending badges, sage Approve (disabled at capacity) / outlined Decline.
- **My Gatherings**: Upcoming / Past / **Saved** tabs — Saved is implemented honestly as device-local bookmarks (heart on Details, localStorage), with the spec's relative-time sub-row on upcoming items.
- **Profile**: real stats strip (Attended = approved count, Hosted, Days Active from `createdAt`) and member-since line.
- **Create**: category icon tiles and a capacity stepper.

## Intentional deviations (API limits, not design choices)

- No **photo upload** step in Create — the gathering API has no image field/upload.
- No **Drafts** tab in Hosting, **reviews** in Profile, **social sign-in** (no Google/Apple IdP configured), **distance slider/map toggle** on Discover (no geo data), or **duration/withdraw** controls — the backend has no endpoints for them. Nothing was faked; toggles that exist (spots-only) are functional filters.
- Multi-step signup/create wizards are client-side groupings of the existing single-call APIs; the borough select is kept as a free-text city to stay consistent with the profile/discovery `city` field.

## Verification

- `npm run lint`, `npm run typecheck`, production `npm run build` — pass.
- Playwright E2E (`frontend/e2e/workflow.spec.ts`) passes against LocalStack on the redesigned UI (updated for wizard steps and the Join header link); screenshots in [`docs/screenshots/`](../docs/screenshots/) were recaptured from the redesigned pages.
- Root backend tests still pass (38/38).
