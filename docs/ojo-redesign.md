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

## Intentional deviations (API limits, not design choices)

- No **photo upload** step in Create — the gathering API has no image field/upload.
- No **Saved** tab in My Gatherings and no profile stats/reviews/social sign-in — the backend has no saved-items, stats, reviews, or social-auth endpoints. Nothing was faked.
- Map toggle on Discover omitted (no map integration in scope).
- Multi-step signup interest/location steps are client-side groupings of the existing single profile creation.

## Verification

- `npm run lint`, `npm run typecheck`, production `npm run build` — pass.
- Playwright E2E (`frontend/e2e/workflow.spec.ts`) passes against LocalStack on the redesigned UI (updated for wizard steps and the Join header link); screenshots in [`docs/screenshots/`](../docs/screenshots/) were recaptured from the redesigned pages.
- Root backend tests still pass (38/38).
