# Project Structure

`hapic` is an npm-workspaces monorepo. The base HTTP client lives in `packages/client` (published as `hapic`); the remaining packages are service-specific clients that build on it, plus a private documentation site.

## Packages & Libraries

| Name                                                  | Package               | Description                                                                 |
|-------------------------------------------------------|-----------------------|-----------------------------------------------------------------------------|
| [packages/client](../packages/client)                | `hapic`               | Base fetch-based HTTP client: request methods, hooks, transformers, headers, errors. **Foundation package** — no internal deps. |
| [packages/harbor](../packages/harbor)                | `@hapic/harbor`       | Client for the [Harbor](https://goharbor.io/) container registry API (projects, repositories, artifacts, robots, webhooks). |
| [packages/loki](../packages/loki)                    | `@hapic/loki`         | Client for [Grafana Loki](https://grafana.com/oss/loki/) (querier, distributor, compactor). |
| [packages/oauth2](../packages/oauth2)                | `@hapic/oauth2`       | OAuth2 / OpenID Connect client (authorize, token, device authorization, userinfo, provider metadata). |
| [packages/vault](../packages/vault)                  | `@hapic/vault`        | Client for [HashiCorp Vault](https://www.vaultproject.io/) (key-value v1/v2, mounts). |
| [packages/victorialogs](../packages/victorialogs)    | `@hapic/victorialogs` | Client for [VictoriaLogs](https://docs.victoriametrics.com/victorialogs/) (ingestor, querier). |
| [packages/youtube](../packages/youtube)              | `@hapic/youtube`      | Client for the [YouTube Data API](https://developers.google.com/youtube/v3/docs) (Google OAuth via `@hapic/oauth2`, channel/playlist item/video reads, resumable upload). |
| [packages/instagram](../packages/instagram)          | `@hapic/instagram`    | Client for the [Instagram API with Instagram Login](https://developers.facebook.com/docs/instagram-platform) (OAuth via `@hapic/oauth2`, long-lived tokens, Reel containers, publish, media reads). |
| [packages/tiktok](../packages/tiktok)                | `@hapic/tiktok`       | Client for TikTok (OAuth v2 with `client_key`, creator info, Content Posting API, chunk plan and chunk upload). |
| [packages/docs](../packages/docs)                    | `@hapic/docs`         | VitePress documentation site (private, not published).                      |

## Package Dependency Layers

Internal dependencies are declared as `peerDependencies` (with `hapic` also listed under `devDependencies` for local builds/tests). Always consult each package's `package.json` for the authoritative graph.

```
Foundation (no internal deps):
  hapic                       (packages/client)

Layer 1 (peerDependency: hapic):
  @hapic/harbor               (packages/harbor)
  @hapic/loki                 (packages/loki)
  @hapic/oauth2               (packages/oauth2)
  @hapic/vault                (packages/vault)
  @hapic/victorialogs         (packages/victorialogs)

Layer 2 (peerDependency: hapic, @hapic/oauth2):
  @hapic/youtube              (packages/youtube)
  @hapic/instagram            (packages/instagram)
  @hapic/tiktok               (packages/tiktok)

Docs (not published):
  @hapic/docs                 (packages/docs)
```

A change to `hapic` (the base `Client`, request/response/hook types, or error helpers) potentially affects **every** other package. Nx `build` depends on `^build`, so building any service client rebuilds `hapic` first.

## Base Package Layout (`packages/client`)

```
packages/client/src/
├── index.ts            # Barrel re-exports + a default `createClient()` instance (export default)
├── module.ts           # Client class — request(), get/post/put/patch/delete/head(), header & hook management
├── registry.ts         # createClientRegistry({ create, id }) — factory for the singleton-registry functions
├── instance.ts         # Base Client's registry: create/use/set/has/unsetClient, isClient (built via createClientRegistry)
├── domain/             # Shared abstract BaseAPI<OPTIONS> + BaseAPIContext for service-client domain objects; call/createError (non-2xx throws)
├── constants.ts        # ResponseType, MethodName enums
├── fetch.ts            # Cross-env fetch/Headers/Blob/FormData/AbortController + proxy (node-fetch-native)
├── request/            # RequestBaseOptions/RequestOptions types, defaults, payload helpers, transformers
├── response/           # Response type, response-type detection, status/type checks, event stream (SSE) parser
├── hook/               # HookManager, HookName enum, request/response/error hook fn types
├── header/             # Header name constants + authorization header (Basic / Bearer / api-key)
├── token/              # BearerToken type, createBearerTokenHook: origin-scoped bearer token request hook (per-request `bearerToken` option)
├── error/              # ClientError + NetworkError/HttpResponseError (@ebec/core BaseError), ErrorCode, isClientError* helpers, strip/clone/redactClientError
└── utils/              # has-own-property, markInstanceof/hasInstanceof/matchesInstanceof (re-exported from @ebec/core), promise, serialize, traverse, type-check
```

## Service Client Layout (e.g. `packages/harbor`)

Every service client follows the same shape:

```
packages/<service>/src/
├── index.ts            # Barrel: re-exports module, instance, config, domains, types
├── module.ts           # <Service>Client extends Client (from hapic) — composes domain *API instances
├── instance.ts         # Per-service singleton registry (one createClientRegistry() call from `hapic`)
├── client.ts           # Re-exports selected base types/helpers from `hapic` (Response, ClientError, …)
├── constants.ts        # Service-specific constants (e.g. extra header names)
├── config/             # Config / ConfigInput types (request options + connectionString/connectionOptions)
├── types.ts             # Top-level shared types for the package
├── domains/            # One subdirectory per API domain
│   ├── base.ts         #   abstract BaseAPI — thin subclass of `hapic`'s BaseAPI (binds the package's Options)
│   ├── index.ts        #   barrel of all domain APIs
│   ├── types.ts         #   BaseAPIContext (alias of `hapic`'s), shared collection/query/response types
│   └── <domain>/
│       ├── module.ts   #     <Domain>API extends BaseAPI — the endpoint methods
│       ├── types.ts     #     request/response payload types for the domain
│       ├── index.ts    #     barrel
│       └── (constants.ts | utils.ts | helper.ts as needed)
├── error/              # Service-specific errors (e.g. connection-string parse errors) — harbor/vault
└── utils/              # Service-specific helpers (connection string, query string, resource id/meta)
```

`@hapic/oauth2` additionally has an `open-id/` directory (OpenID Connect client, provider metadata, URL helpers). `@hapic/vault` keeps key-value engine variants under `domains/key-value/{v1,v2}.ts`.

The platform clients (`youtube`, `instagram`, `tiktok`) have no `client.ts` (consumers import errors and guards from `hapic`); `instagram` and `tiktok` add `oauth2/` (an `OAuth2Client` subclass with its `TokenAPI`, and TikTok's `AuthorizeAPI`, plus its `is*` guard). They share these contracts, each asserted in their specs:

- Config `{ request, options: { token, oauth2, ... } }`; `options` is the one object the client, its domains and the token hook share; `setToken` / `unsetToken` change `options.token`.
- `redirect: 'manual'` and `errorTransform: stripClientError` by default, also on the inner `OAuth2Client` (built from `options.oauth2` without `baseURL` and `headers`, or a passed instance used as is; Instagram and TikTok accept only their own subclass and throw `<Pkg>ErrorCode.OAUTH2_CLIENT_INVALID` for any other `OAuth2Client`); its endpoints reject a 3xx through `BaseAPI.call`.
- The token through `hapic`'s `createBearerTokenHook` with the package's API origins only (never an OAuth endpoint, a TikTok `upload_url` host or another origin).
- Every domain method's last parameter (`RequestCallOptions`) takes a per-call `token`, mapped to the request's `bearerToken` by `withCallOptions` in `domains/base.ts`; it never mutates `options`. Instagram's `longLivedToken.exchange` / `refresh` are the exception (`LongLivedTokenCallOptions`, no `token`: their token is in their input).
- Domain requests go through `hapic`'s `BaseAPI.call` / `createError` (TikTok overrides `call` for a 2xx `error.code` other than `ok`); a URL with a credential in its query is requested with a per-request `errorTransform` that drops the query (`redactClientError` from `hapic`).
- A binary body is sent with `transform: []`; client-side refusals are `YoutubeError` / `InstagramError` / `TiktokError` with a code.

## Package Exports

Every published package is **ESM-only** (`"type": "module"`) and exposes a single entry point with types:

```json
{
  "type": "module",
  "main": "dist/index.mjs",
  "types": "dist/index.d.mts",
  "exports": {
    "./package.json": "./package.json",
    ".": {
      "types": "./dist/index.d.mts",
      "import": "./dist/index.mjs"
    }
  },
  "files": ["dist/", "assets/"]
}
```

Each package keeps the images its README shows (`logo.svg`, diagrams) in `packages/<pkg>/assets/`. The README references them by relative path (`./assets/logo.svg`); npm rewrites such paths through `repository.directory`, so every package manifest sets it. The root README uses the hapic mark and the request lifecycle diagram from `packages/client/assets/`, and the docs site logo (`packages/docs/src/public/logo.svg`) is a static copy of that mark.

The public API of each package is whatever its `src/index.ts` barrel re-exports. Anything not re-exported from `index.ts` is internal.

## Separation of Concerns

- **Transport / request lifecycle** → `packages/client` (`Client`, hooks, transformers, fetch wrapper).
- **Service endpoint logic** → each service package's `domains/<domain>/module.ts` (`*API` classes).
- **Connection / auth config** → each service package's `config/` + `module.ts` `applyConfig()`.
- **Singleton lifecycle** → each package's `instance.ts`.
- **Cross-package type/helper sharing** → re-export from `hapic` (never duplicate base types).
