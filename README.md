# Hangout Backend

Deployable TypeScript backend for Hangout: AWS CDK infrastructure, a single Node.js Lambda behind an API Gateway HTTP API, Amazon Cognito JWT authentication, and DynamoDB persistence. No frontend, messaging, payments, or notifications are included.

## Architecture

- **Infrastructure**: CDK stack `lib/hangout-stack.ts` — HTTP API, one Lambda (`src/index.ts` → `src/app.ts`), Cognito user pool + client, and three DynamoDB tables (users, gatherings, participations). Tables use `PAY_PER_REQUEST` and `RemovalPolicy.DESTROY` so student-account teardown is clean.
- **Routing/auth**: Public routes are `GET /health`, `GET /gatherings`, and `GET /gatherings/{gatheringId}`. All other routes require a Cognito JWT via the HTTP API JWT authorizer. The Lambda also derives identity from the verified `sub` claim and rejects requests without one; client-supplied user/host IDs are never trusted (strict request schemas reject them).
- **Data model**: Single-table-per-entity with `PK`/`SK` keys. Gatherings and participations have a `GSI1` for open-gathering discovery and per-user participation listing. Duplicate participation requests are prevented by a conditional put on `(gatheringId, userId)`. Host approval runs a DynamoDB transaction that increments `confirmedCount` only when the gathering is `OPEN` and `confirmedCount < capacity`, and flips the participation from `PENDING` to `APPROVED` only when still pending — concurrent approvals cannot exceed capacity.
- **Privacy**: Public gathering responses are built field-by-field and never include `hostId` or any profile data.
- **IAM**: The Lambda receives read/write grants only on its three tables.

Region and stage are configurable: the stage comes from CDK context `stage` (default `dev`) or the `STAGE` environment variable, and the region from the AWS profile/CDK environment (`CDK_DEFAULT_REGION` / `AWS_REGION`). No region, account, or secrets are hardcoded or committed.

## API

All responses are JSON. Errors use `{ "error": { "code": "...", "message": "...", "details": [...] } }`.

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/health` | none | `{"status":"ok"}` |
| POST | `/profile` | JWT | Create own profile → 201, 409 if it exists |
| GET | `/profile` | JWT | Get own profile → 404 if none |
| PATCH, PUT | `/profile` | JWT | Update own profile → 404 if none |
| POST | `/gatherings` | JWT | Create gathering → 201 |
| GET | `/gatherings` | none | Discover open gatherings; query `city`, `activityType`, `from` (ISO datetime), `limit` (1–50, default 20), `cursor` |
| GET | `/gatherings/{gatheringId}` | none | Gathering details (public fields only) |
| POST | `/gatherings/{gatheringId}/cancel` | JWT host | Cancel gathering → 409 if already cancelled |
| POST | `/gatherings/{gatheringId}/participations` | JWT | Request to join → 201; 403 for the host; 409 duplicate/not-open |
| GET | `/gatherings/{gatheringId}/participations` | JWT host | List requests for own gathering |
| POST | `/gatherings/{gatheringId}/participations/{participationId}/approve` | JWT host | Approve → 409 if full, not pending, or cancelled |
| POST | `/gatherings/{gatheringId}/participations/{participationId}/decline` | JWT host | Decline a pending request |
| GET | `/my-participations` | JWT | List own participation requests |

`{participationId}` is the value returned by the host listing endpoint (`<gatheringId>:<participantUserId>`); a bare participant user ID is also accepted.

### Examples

Create a profile:

```http
POST /profile
Authorization: Bearer <id-token>
Content-Type: application/json

{"displayName":"Ada","city":"London","interests":["hiking"]}
```

Create a gathering:

```http
POST /gatherings
Authorization: Bearer <id-token>
Content-Type: application/json

{
  "title": "Park picnic",
  "description": "Bring snacks",
  "activityType": "outdoors",
  "venueName": "Central Park",
  "venueAddress": "1 Park Lane",
  "city": "London",
  "startTime": "2026-12-20T11:00:00Z",
  "capacity": 5
}
```

Discovery errors and validation: invalid bodies return `400 VALIDATION_ERROR` with per-field details; malformed JSON returns `400 INVALID_JSON`; unauthenticated protected routes return `401 UNAUTHORIZED`; ownership failures return `403 FORBIDDEN`.

## Frontend

A Next.js + TypeScript frontend implementing the Holiday Hangout Figma design lives in [`frontend/`](frontend/README.md) (shadcn/ui components customized with the Figma tokens, Hugeicons icons). It runs against the same API and Cognito pool locally via LocalStack:

```bash
# from repo root: start LocalStack and deploy (see frontend/README.md for the CORS note)
npm run localstack:bootstrap && npm run localstack:deploy
cd frontend && npm install && npm run dev   # http://localhost:3000
```

Playwright end-to-end verification of the full host-to-participant workflow is in `frontend/e2e/` (`cd frontend && npm run test:e2e`); screenshots are in [`docs/screenshots/`](docs/screenshots/). Backend issues #1–#5 remain open until real-AWS deployment is independently verified — the frontend does not change that.

## London seed data (LocalStack only)

Populate the local environment with 18 realistic London gatherings, demo hosts/participant and seeded participation requests — through the existing API, idempotently:

```powershell
$env:API_URL="http://<api-id>.execute-api.localhost.localstack.cloud:4566"
$env:USER_POOL_ID="<UserPoolId output>"; $env:USER_POOL_CLIENT_ID="<UserPoolClientId output>"
$env:AWS_ENDPOINT_URL="http://localhost:4566"
npm run seed          # seed; safe to re-run
npm run seed:clear    # cancel only the seed gatherings (user-created records preserved)
```

Details, demo accounts, reset behaviour and how to add cities: [`docs/seed-data.md`](docs/seed-data.md). Photography provenance/licences: [`docs/image-licenses.md`](docs/image-licenses.md).

## Local setup

Requires Node.js 20+ and npm.

```bash
npm install
npm test          # Vitest unit/integration tests (in-memory repository)
npm run typecheck
npm run synth     # CDK synthesis check (no AWS credentials needed)
npm run format    # Prettier
```

## Deployment (AWS Builder student account)

1. Install the AWS CLI v2 and sign in / configure a named profile for your AWS Builder student account, making sure the profile has a default region (for example `us-east-1` or the region your programme provides):

   ```bash
   aws configure --profile hangout
   aws sts get-caller-identity --profile hangout
   ```

   Never commit credentials; they must live only in `~/.aws` or environment variables provided by your account setup.

2. Bootstrap CDK in that account/region once (uses AWS Builder credits for the bootstrap resources):

   ```bash
   npx cdk bootstrap --profile hangout
   ```

3. Deploy. Set `AWS_REGION` to match your profile, or pass `--region` through the profile configuration. The stage defaults to `dev`:

   ```bash
   set AWS_REGION=us-east-1   # Windows PowerShell: $env:AWS_REGION="us-east-1"
   npx cdk deploy --profile hangout -c stage=dev --require-approval never
   ```

   To deploy a different stage: `npx cdk deploy --profile hangout -c stage=test`.

4. Note the stack outputs printed at deploy time: `ApiUrl`, `UserPoolId`, `UserPoolClientId`.

## Deployed end-to-end verification

The script in `scripts/e2e.ts` provisions three temporary Cognito users (host, participant, contender), runs the full workflow against the deployed API — health, unauthenticated rejection, profile creation, gathering creation, city discovery without private data, duplicate request rejection, host-not-joining-own-gathering, non-host approval/cancellation rejection, host approval, capacity rejection, confirmed attendance, and host cancellation — then deletes the temporary users.

```bash
set API_URL=https://<api-id>.execute-api.<region>.amazonaws.com
set USER_POOL_ID=<from stack outputs>
set USER_POOL_CLIENT_ID=<from stack outputs>
set AWS_REGION=<region>
set AWS_PROFILE=hangout
npm run test:e2e:deployed
```

`E2E_PASSWORD` is optional; when unset a strong random password is generated for the run and nothing is printed or stored. Copy `.env.example` as a template for these variables, but never commit a filled-in copy.

## Teardown

```bash
npx cdk destroy --profile hangout -c stage=dev
```

This removes the API, Lambda, Cognito pool, and tables (tables use `DESTROY` removal), so no ongoing charges remain on a student account.

## Local development with LocalStack

The same CDK stack can be deployed to a local LocalStack emulator with `lstk cdk` and tested with the deployed-E2E script — no real AWS account or costs involved, and the production AWS path is unchanged. See [docs/localstack.md](docs/localstack.md) for setup, feasibility findings (including which LocalStack plan tiers include Cognito/HTTP API), limitations, and verified results.

```bash
npm install -g @localstack/lstk   # requires Docker running
lstk start                        # or the Docker fallback documented in docs/localstack.md
npm run localstack:bootstrap
npm run localstack:deploy
# set API_URL / USER_POOL_ID / USER_POOL_CLIENT_ID / AWS_ENDPOINT_URL from stack outputs, then:
npm run test:e2e:deployed
```

## Project layout

- `bin/app.ts` — CDK app entrypoint (stage/region configuration)
- `lib/hangout-stack.ts` — all AWS infrastructure
- `src/app.ts` — HTTP routing, auth-derived identity, authorization, responses
- `src/validation.ts` — Zod request schemas
- `src/repository.ts` — DynamoDB repository (conditional writes, transactions, discovery pagination)
- `src/types.ts` — domain types
- `src/index.ts` — production Lambda wiring
- `test/` — Vitest suites using an in-memory repository that mirrors the DynamoDB conditional/transaction semantics
- `scripts/e2e.ts` — deployed end-to-end verification
