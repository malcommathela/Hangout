# LocalStack local development

Runs the existing CDK stack (`lib/hangout-stack.ts`) against LocalStack instead of real AWS — same infrastructure code, no Terraform/SAM rewrite, no architecture change. The real-AWS path (`npm run deploy`, `npm run test:e2e:deployed` against a deployed API) is unchanged; the only stack difference under LocalStack is one extra Lambda environment variable (`AWS_ENDPOINT_URL_DYNAMODB`) when the `localstack` CDK context is `true`, which is absent from production synthesis.

Issues #1–#5 stay open: LocalStack verification is not real-AWS verification.

## Feasibility findings (verified 2026-12-17)

| Service used by this stack | LocalStack support | Result here |
| --- | --- | --- |
| Lambda (Node.js 22, bundled zip asset) | Available; CDK asset deployment requires a paid plan (agent-token license used here is Pro/Enterprise-tier) | Deployed and invoked successfully |
| API Gateway HTTP API + Cognito JWT authorizer | Available on Base+ / Student / Pro plans; **excluded from the free Hobby plan** | Routes, JWT validation, and `401` for unauthenticated calls behaved as on AWS |
| DynamoDB (GSI queries, conditional puts, `TransactWriteCommand`) | Available on all plans | All flows passed, including transactional capacity enforcement |
| Cognito User Pools (AdminCreateUser, password auth) | Available on Base+ / Student / Pro; **excluded from Hobby** | Users created, authenticated, and deleted by the E2E script |

Blockers found and how they were handled:

1. **`lstk start` fails on this machine: "Port 4548 is already in use."** A Windows driver-host process (`WUDFHost`) holds `127.0.0.1:4548`, which `lstk` requires. `lstk doctor` itself passes. Workaround used: run the same `localstack/localstack-pro` image directly with Docker (publishing only port 4566), then use `lstk --endpoint-url http://localhost:4566 cdk …` / `lstk aws …` proxies against it, which LocalStack documents for externally managed emulators. On a machine without the port conflict, plain `lstk start` works.
2. **Authentication requires a LocalStack account/license.** `lstk login` is an interactive browser flow. For headless/agent use, LocalStack documents a short-lived agent token (`POST https://v2.api.localstack.cloud/v1/auth/agent-token`). That token was used only in the local shell/container environment — never printed, never committed. For persistent use, create an account, pick a plan that includes Cognito User Pools and API Gateway HTTP API (Student via GitHub Education, or Base+), and run `lstk login`.
3. **Lambda → DynamoDB endpoint:** sibling Lambda containers cannot resolve `host.localstack.internal` on Docker Desktop here (`ENOTFOUND`). `http://host.docker.internal:4566` (the published host port) works and is what the stack sets under the `localstack` context.
4. **Free Hobby plan is insufficient** for this stack (no Cognito User Pools, no HTTP API). Do not silently substitute mocks for those services.

Behavioral differences/bugs LocalStack exposed (both would also fail on real AWS):

- Payload format 2.0 events carry `requestContext.http.method`/`rawPath`, not `httpMethod`/`path`. The router now handles both formats; regression tests in `test/payload-format.test.ts`.
- `capacity` is a DynamoDB reserved word; the approval transaction now uses `#capacity`. Regression test in `test/repository.test.ts`.

LocalStack caveat from upstream docs: updating CDK stacks in place can leave inconsistent state — prefer destroy + redeploy locally (used here after the endpoint fix).

## Setup

Prerequisites: Docker (daemon running), Node.js 20+, AWS CDK CLI ≥ 2.177 (`npm i -g aws-cdk` or the repo's local `aws-cdk`), and `lstk`:

```bash
npm install -g @localstack/lstk
lstk --version
lstk doctor
```

Start the emulator (interactive browser login on first run):

```bash
lstk start            # or: lstk start --non-interactive with LOCALSTACK_AUTH_TOKEN set
curl http://localhost:4566/_localstack/health
```

If `lstk start` fails with a port conflict like the one above, run the image directly and keep using `lstk` proxies with `--endpoint-url`:

```powershell
docker run -d --name localstack-hangout -p 4566:4566 `
  -e LOCALSTACK_AUTH_TOKEN=<your-token> `
  -v hangout-ls-volume:/var/lib/localstack `
  -v //var/run/docker.sock:/var/run/docker.sock `
  localstack/localstack-pro:latest
```

## Deploy and test locally

```bash
npm run localstack:bootstrap   # lstk cdk bootstrap (account 000000000000, us-east-1)
npm run localstack:deploy      # lstk cdk deploy -c stage=dev -c localstack=true
```

Note the outputs (`ApiUrl`, `UserPoolId`, `UserPoolClientId`), then run the same deployed-E2E script against LocalStack (PowerShell):

```powershell
$env:API_URL="http://<api-id>.execute-api.localhost.localstack.cloud:4566"
$env:USER_POOL_ID="<UserPoolId output>"
$env:USER_POOL_CLIENT_ID="<UserPoolClientId output>"
$env:AWS_ENDPOINT_URL="http://localhost:4566"
Remove-Item Env:AWS_REGION -ErrorAction SilentlyContinue
npm run test:e2e:deployed
```

The script accepts a standard `AWS_ENDPOINT_URL`/`AWS_ENDPOINT_URL_COGNITO_IDENTITY_PROVIDER` for Cognito and falls back to dummy `test` credentials only when the endpoint is a local one and no real credentials are configured. It provisions three temporary users and deletes them in a `finally` block, including on failure.

Teardown:

```bash
npm run localstack:destroy     # removes the local stack resources
lstk stop                      # or: docker rm -f localstack-hangout
```

## Results (2026-12-17, this machine)

- `lstk cdk bootstrap` and deploy: success (LocalStack 2026.12.0, Pro image, `us-east-1`, account `000000000000`).
- Unit tests: 34/34 passed (`npm test`), `npm run typecheck` passed, production `npx cdk synth` passed with no LocalStack env vars in the template.
- Deployed-formula E2E against LocalStack: **all 19 checks passed** — health, unauthenticated `401`, profile creation ×3, gathering creation, city discovery without `hostId`, join request, duplicate `409`, host-joining-own `403`, contender request, host listing, non-host approval `403`, host approval `200`, over-capacity approval `409`, participant sees `APPROVED`, non-host cancel `403`, host cancel `200`.
- Cleanup verified: `cognito-idp list-users` on the local pool returns an empty list after the run (script deletes its temporary users even on failure).

No credentials or tokens are stored in this repository; `.lstk/` is gitignored.
