# Testing

## Setup

- **Runner**: [Vitest](https://vitest.dev/) (TypeScript handled by Vite/esbuild — no build step required to test a package's own source).
- **Test location**: `packages/<pkg>/test/unit/**/*.{spec,test}.{ts,js}`
- **Config**: `packages/<pkg>/test/vitest.config.ts` (one per package). `globals: true` exposes `describe` / `it` / `expect` without imports (so the Jest-style specs run unchanged).
- **Environment**: `node` (Vitest default); `NODE_ENV=test` is set automatically.

The `include` glob matches `*.spec.ts` / `*.test.ts` under each package's `test/unit/` directory.

Type-level tests (`expectTypeOf`) live in `test/unit/**/*.spec-d.ts` and only run where the package's Vitest config enables `typecheck`; in a plain `*.spec.ts` they assert nothing.

## Running Tests

```bash
npm run test                                   # nx run-many -t test — all packages
npm run test --workspace=packages/harbor       # a single package
npm run test --workspace=packages/client -- --coverage   # with coverage
cd packages/client && npm run test:coverage    # equivalent, per-package
```

Tests import from the package's `src` directly (e.g. `import { Client } from '../../src'`), so changes are picked up without rebuilding. Service-client tests additionally import the built `hapic` package (resolved to `packages/client/dist`), so build the base client first (`npm run build`) before running them.

## Test Layers

### Unit tests

All current tests are unit tests. They instantiate a `Client`, a service client (e.g. `HarborClient`), or a single domain `*API` directly and assert behavior:

- **Base client** (`packages/client/test/unit/`) — header get/set/unset, authorization header stringifying, baseURL, hook registration/removal, error helpers, inherited-instance behavior.
- **Service clients** — `instance.spec.ts` covers the singleton registry + `connectionString` parsing; `domains/*.spec.ts` cover each domain API's request construction and response shaping.

There are **no integration tests** against live services and **no Docker/infrastructure** requirements — tests run fully in-process.

The platform clients (`youtube`, `instagram`, `tiktok`) test their domains on `hapic`'s `MemoryTransport`. Behaviour that depends on the real `fetch` is tested against a loopback `node:http` server (`127.0.0.1`, port 0) in the package's `test/utils/fake-server.ts`: in `youtube` a streamed `ReadableStream` body with its `Content-Length`, raw `Uint8Array` bytes, a body stream that errors and the redacted error of a failed upload (`test/unit/domains/upload-stream.spec.ts`); in `tiktok` a chunk's bytes, a streamed chunk with its `Content-Length`, no token to the upload host and the redacted error of a failed chunk (`test/unit/domains/upload.spec.ts`); in `youtube` and `instagram` a redirect that must not be followed and the token kept off another origin (`test/unit/module-fetch.spec.ts`). Each has a wiring spec `test/unit/module.spec.ts` (token origins, `setToken`, per-call precedence on every domain method that takes a token, concurrent per-call tokens, own `Authorization`, the inner OAuth2 client). Never call a real provider.

## Test Helpers & Fixtures

- Shared fixture data lives under `packages/<pkg>/test/data/` (e.g. `packages/client/test/data/`).
- The `include` glob only matches `*.spec.ts` / `*.test.ts`, so a `mock-util.ts` helper is naturally excluded — name shared helpers `mock-util.ts` (or place them outside `unit/`) so they aren't collected as test suites.

## Testing Philosophy

Tests should assert *expected* behavior based on the client contract and the architecture docs — not merely confirm what the implementation currently does. A failing test may surface a real bug rather than a stale test.

When testing a domain `*API`, prefer constructing the API with a real `Client` (or the service client) and asserting the request/response transformation. The `BaseAPI` accepts either a `Client` or raw `RequestBaseOptions`, so a domain API can be exercised in isolation. Avoid hitting the network — assert on how options/URLs/headers are built and how responses are shaped, using the client's hooks or a stubbed `fetch` where a round-trip is unavoidable.

## Code Coverage

```bash
npm run test:coverage --workspace=packages/client   # reports to packages/client/coverage
```

The base package enforces global thresholds in `packages/client/test/vitest.config.ts`:

| Metric     | Threshold |
|------------|-----------|
| branches   | 58%       |
| functions  | 77%       |
| lines      | 73%       |
| statements | 73%       |

Coverage uses the V8 provider, collected from `src/**/*.{ts,tsx,js,jsx}` (excluding `*.d.ts`). Coverage output goes to each package's `coverage/` (git-ignored).

## CI Pipeline

GitHub Actions (`.github/workflows/main.yml`) runs on push/PR to `master`:

```
install → build → ├─ lint  (npm run lint)
                  └─ tests (matrix: client, harbor, instagram, oauth2, tiktok, youtube)  → release (release-please) + docs deploy
```

> **Note:** the CI test matrix runs `client`, `harbor`, `instagram`, `oauth2`, `tiktok` and `youtube`. `loki`, `vault`, and `victorialogs` have local test suites but are **not** in the CI matrix — run them locally (`npm run test --workspace=packages/<pkg>`) when changing them. A separate `codecov.yml` workflow uploads coverage.

## Writing New Tests

1. Place test files in `packages/<pkg>/test/unit/` with the `.spec.ts` extension (mirror the `src/` path where practical, e.g. `test/unit/domains/project.spec.ts`).
2. Import from `../../src` (or the relative path to source), instantiate the class under test, and assert on observable behavior.
3. Keep the per-package coverage thresholds satisfied (notably for `packages/client`).
4. Run `npm run test --workspace=packages/<pkg>` to verify.
