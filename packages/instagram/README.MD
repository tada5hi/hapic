<p align="center">
    <img src="./assets/logo.svg" alt="@hapic/instagram logo" width="120" />
</p>

<h1 align="center">@hapic/instagram</h1>

<p align="center">
    <b>Typed HTTP client for the Instagram API with Instagram Login: OAuth, long-lived tokens, Reels and media.</b><br>
    You stop unwrapping the code exchange answer, building versioned Graph paths and keeping secrets out of logged URLs by hand,<br>
    and a Reel goes from container to published media in three typed calls.
</p>

<p align="center">
    <a href="https://www.npmjs.com/package/@hapic/instagram"><img src="https://img.shields.io/npm/v/@hapic/instagram" alt="npm version" /></a>
    <a href="https://github.com/tada5hi/hapic/actions/workflows/main.yml"><img src="https://github.com/tada5hi/hapic/actions/workflows/main.yml/badge.svg" alt="CI" /></a>
    <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License: MIT" /></a>
</p>

<p align="center">
    <a href="https://hapic.tada5hi.net/packages/instagram"><b>Documentation</b></a>
    ·
    <a href="#why-hapicinstagram">Why</a>
    ·
    <a href="#installation">Installation</a>
    ·
    <a href="#configuration">Configuration</a>
    ·
    <a href="#oauth-and-tokens">OAuth</a>
    ·
    <a href="#user">User</a>
    ·
    <a href="#publishing-a-reel">Reels</a>
    ·
    <a href="#media">Media</a>
    ·
    <a href="#errors">Errors</a>
    ·
    <a href="#api">API</a>
    ·
    <a href="#notes">Notes</a>
</p>

---

## Why @hapic/instagram?

Instagram's API with Instagram Login spreads one sign-in over three hosts: the consent page on `www.instagram.com`, the code exchange on `api.instagram.com`, whose answer is wrapped in a `data` array, and the long-lived token calls on `graph.instagram.com`, which carry the app secret and the token in the query string. Publishing a Reel is then a container, a status poll and a publish call against versioned paths, each answer to be checked for `response.ok`.

| Concern | Without it (`fetch`) | With `@hapic/instagram` |
|---|---|---|
| **OAuth** | You build the consent URL, post the code exchange and unwrap `{ data: [ ... ] }`. | `client.oauth2` is an `InstagramOAuth2Client` (an `OAuth2Client` of `@hapic/oauth2`) on Instagram's endpoints; the answer is unwrapped to the token and typed with `user_id`, and a `3xx` rejects. |
| **Long-lived tokens** | You send `client_secret` and `access_token` in a query string that ends up in error messages. | `longLivedToken.exchange(...)` and `refresh(...)`; a thrown error keeps no query string. |
| **Token scope** | You add `Authorization` to each request and keep it off other hosts. | `options.token` is attached only to requests to the Graph API origin, and only when the request sets no `Authorization` itself. |
| **Many users, one client** | You create a client per user, or pass headers around. | Every API method takes a per-call `token`, which wins over `options.token` for that call only; concurrent calls do not interfere. |
| **Versioned paths** | You prefix every path with `v27.0` and encode the ids. | Every path is `<version>/<id>/<edge>`, with `options.version` (default `v27.0`) and encoded ids. |
| **Reel publishing** | Three requests with their own bodies and status values. | `container.createReel`, `container.getStatus` (`ContainerStatus`), `media.publish`. |
| **Error statuses** | `fetch` resolves on a 4xx or 5xx and follows redirects. | Every status outside 200 to 299 rejects with an `HttpResponseError` that keeps the status and the decoded body; redirects are not followed. |

<p align="center">
    <img src="./assets/reel-publishing.svg" alt="Step 1: container.createReel posts media_type REELS with the video_url and the caption to the user's media edge and resolves with the container id; Instagram then fetches the video from the URL. Step 2: container.getStatus reads the container's status_code: IN_PROGRESS means wait and poll again, FINISHED means ready to publish, ERROR and EXPIRED mean create a new container; a container expires after 24 hours. Step 3: media.publish posts the creation_id to the user's media_publish edge and resolves with the id of the published media, which counts against the publishing limit; media.getOne reads its permalink." width="100%" />
</p>

## Installation

```bash
npm install hapic @hapic/oauth2 @hapic/instagram --save
```

- ESM only (`import`, no `require`).
- Node.js `>=22.0.0`. The client is built on `fetch`, so it also runs in browsers and workers.
- `hapic` and `@hapic/oauth2` are peer dependencies: `InstagramClient` extends `hapic`'s `Client` and holds an `OAuth2Client`, so install all three.

## Configuration

```typescript
import { createClient } from '@hapic/instagram';

const client = createClient({
    request: {
        timeout: 30_000,
    },
    options: {
        token: async () => tokenStore.accessToken(),
        version: 'v27.0',
        oauth2: {
            clientId: '990602627938098',
            clientSecret: 'my-app-secret',
            redirectUri: 'https://app.example.com/instagram/callback',
        },
    },
});

client.setToken('IGAA...'); // replaces options.token
client.unsetToken();        // removes it
```

`createClient(config)` and `new InstagramClient(config)` take the same object:

| Key | Type | Description |
|---|---|---|
| `request` | `ClientOptionsInput` from `hapic` | Options of the underlying `hapic` client. `baseURL` defaults to `https://graph.instagram.com/`, `redirect` to `'manual'` and `errorTransform` to `stripClientError`; each can be overridden. All options: [The Client](https://hapic.tada5hi.net/guide/client). |
| `options` | `Options` | `token`, `oauth2` and `version`, see below. |

| Option | Type | Description |
|---|---|---|
| `token` | `BearerToken` (`string \| () => string \| Promise<string>`) | The Instagram user access token, or a function called before every API request. Sent as `Authorization: Bearer <token>`. `setToken(token)` and `unsetToken()` change it. |
| `oauth2` | `Options` of `@hapic/oauth2`, or an `InstagramOAuth2Client` | Your app registration (`clientId`, `clientSecret`, `redirectUri`, `scope`). The Instagram endpoints are set; a value you pass replaces them. A ready `InstagramOAuth2Client` is used as it is; any other `OAuth2Client` throws an `InstagramError` (`oauth2_client_invalid`), as it would skip the unwrap. |
| `version` | `string` | The Graph API version of every path. Default `v27.0` (`INSTAGRAM_GRAPH_VERSION`). |

- The token goes only to requests whose origin is the client's `baseURL`, and only when the request has no `Authorization` header of its own.
- `options` is one object shared by all domain objects and read on every request.
- The inner `client.oauth2` gets the same `request` options without `baseURL` and `headers`, so the redirect and error defaults apply to it; it never gets the token.
- `client.longLivedToken` runs on a client of its own with the same `request` options without `headers` (so on the Graph API `baseURL`), without the token.

### Per-call token

Every API method's last parameter takes a `token` (string or function) for that call only:

```typescript
const [a, b] = await Promise.all([
    client.user.getMe({}, { token: userA.accessToken }),
    client.user.getMe({}, { token: () => userB.accessToken() }),
]);
```

- Precedence: the per-call token, then `options.token`, then none. An empty per-call token sends no `Authorization`.
- It goes to the client's `baseURL` origin only (the Graph API's unless you set another, so set only one you trust) and is never written to `options`, so concurrent calls for different users on one client keep their tokens apart.
- The long-lived token methods take no `token`: their token is the one in their input.

## OAuth and tokens

```typescript
import { InstagramScope, createClient } from '@hapic/instagram';

const client = createClient({
    options: {
        oauth2: {
            clientId: '990602627938098',
            clientSecret: 'my-app-secret',
            redirectUri: 'https://app.example.com/instagram/callback',
        },
    },
});

// 1. send the browser to the consent page
const url = client.oauth2.authorize.buildURL({
    scope: [InstagramScope.BUSINESS_BASIC, InstagramScope.BUSINESS_CONTENT_PUBLISH].join(','),
    state: 'af0ifjsldkj',
});

// 2. in the callback, exchange the code for a short-lived token
const short = await client.oauth2.token.createWithAuthorizationCode({ code: 'code-from-callback' });
// short.user_id: string | number

// 3. trade it for a long-lived token
const long = await client.longLivedToken.exchange({
    access_token: short.access_token,
    client_secret: 'my-app-secret',
});

// 4. refresh the long-lived token before it expires
const refreshed = await client.longLivedToken.refresh({ access_token: long.access_token });
```

| Step | Method | Request |
|---|---|---|
| Consent URL | `oauth2.authorize.buildURL(parameters)` | `https://www.instagram.com/oauth/authorize` |
| Code exchange | `oauth2.token.createWithAuthorizationCode({ code })` | `POST https://api.instagram.com/oauth/access_token`, form body with `client_id`, `client_secret`, `grant_type`, `redirect_uri`, `code` |
| Long-lived token | `longLivedToken.exchange({ access_token, client_secret })` | `GET access_token?grant_type=ig_exchange_token&client_secret=...&access_token=...` |
| Refresh | `longLivedToken.refresh({ access_token })` | `GET refresh_access_token?grant_type=ig_refresh_token&access_token=...` |

- The code exchange answers `{ data: [{ access_token, user_id, permissions }] }`; `InstagramOAuth2Client` unwraps the first entry, and an older unwrapped answer passes as it is. The result is typed `InstagramTokenAnswer`, so `short.user_id` is `string | number` without a type argument.
- A `3xx` of the token endpoint rejects with an `HttpResponseError` that keeps no client secret, as does a `2xx` answer without an `access_token` (e.g. an empty `data` array).
- The code exchange answers no `expires_in` (a short-lived token lasts an hour); the long-lived token's `expires_in` is the one to store.
- `exchange` and `refresh` resolve `{ access_token, token_type, expires_in }` (`LongLivedToken`). They run on a client of their own, so `options.token` is not attached; any status outside 200 to 299, a `3xx` included, rejects, and a thrown error carries the URL without its query string. Their last parameter takes `signal` and `timeout` (`LongLivedTokenCallOptions`).
- `InstagramScope` holds `instagram_business_basic`, `instagram_business_content_publish`, `instagram_business_manage_comments` and `instagram_business_manage_messages`. Instagram accepts the scopes comma- or space-separated; an array is joined with spaces by `@hapic/oauth2`.
- The client does not store tokens: put the long-lived token into `options.token` (`client.setToken(...)`) or pass it per call yourself.

## User

```typescript
const me = await client.user.getMe();
// { user_id: '17841400000000000', username: 'acme', id: '...' }

const limit = await client.user.getPublishingLimit(me.user_id!);
// { quota_usage: 3, config: { quota_total: ..., quota_duration: 86400 } }
```

| Method | Request | Result |
|---|---|---|
| `getMe({ fields? })` | `GET <version>/me?fields=user_id,username` | `InstagramUser` (`id`, `user_id`, `username` and any other field you ask for) |
| `getPublishingLimit(userId, { since? })` | `GET <version>/<userId>/content_publishing_limit?fields=quota_usage,config` | `PublishingLimit`: the first entry of `data` |

- `fields` defaults to `['user_id', 'username']` and is sent comma-joined (`getMe({ fields: ['user_id', 'name'] })`).
- A per-call token goes after the query: `getMe({}, { token })`.
- `since` is a Unix timestamp in seconds within the last 24 hours.
- An answer without an entry rejects with an `InstagramError` (`isInstagramError`), code `InstagramErrorCode.PUBLISHING_LIMIT_MISSING`.

## Publishing a Reel

```typescript
import { ContainerStatus } from '@hapic/instagram';

const userId = me.user_id!;

const container = await client.container.createReel(userId, {
    video_url: 'https://cdn.example.com/reels/launch.mp4',
    caption: 'Launch day',
    share_to_feed: true,
});

let status = await client.container.getStatus(container.id);

while (status.status_code === ContainerStatus.IN_PROGRESS) {
    await new Promise((resolve) => setTimeout(resolve, 10_000));
    status = await client.container.getStatus(container.id);
}

if (status.status_code === ContainerStatus.FINISHED) {
    const media = await client.media.publish(userId, container.id);
    const { permalink } = await client.media.getOne(media.id);
}
```

| Method | Request | Result |
|---|---|---|
| `container.createReel(userId, input)` | `POST <version>/<userId>/media` with `{ media_type: 'REELS', ...input }` | `{ id }` of the container |
| `container.getStatus(containerId)` | `GET <version>/<containerId>?fields=status_code` | `{ id, status_code }` |
| `media.publish(userId, creationId)` | `POST <version>/<userId>/media_publish` with `{ creation_id }` | `{ id }` of the published media |

- `ReelContainerInput`: `video_url` (required; Instagram downloads the video from it, so it must be public), `caption`, `share_to_feed`, `cover_url`, `thumb_offset`.
- `ContainerStatus`: `IN_PROGRESS`, `FINISHED`, `ERROR`, `EXPIRED`, `PUBLISHED`. Publish only a `FINISHED` container.
- The client does not poll: the loop above is yours, and so is its interval.

## Media

```typescript
const page = await client.media.getMany(userId, { limit: 25 });

for (const item of page.data) {
    console.log(item.id, item.media_type, item.permalink);
}

const next = await client.media.getMany(userId, { limit: 25, after: page.paging?.cursors?.after });
```

| Method | Request | Default fields |
|---|---|---|
| `media.getOne(mediaId, { fields? })` | `GET <version>/<mediaId>` | `id`, `permalink` |
| `media.getMany(userId, query?)` | `GET <version>/<userId>/media` | `id`, `caption`, `timestamp`, `permalink`, `media_type` |

- `MediaQuery` of `getOne`: `fields`.
- `MediaListQuery`: `fields`, `limit`, the cursors `after` and `before`, and `since` and `until` as Unix seconds. Keys you leave out are not sent.
- `getMany` resolves `{ data, paging }` (`MediaListResponse`).

## Client registry

```typescript
import { createClient, setClient, useClient } from '@hapic/instagram';

setClient(createClient({ options: { token: 'IGAA...' } }));

// anywhere else
const client = useClient();
```

`createClient`, `useClient`, `setClient`, `hasClient`, `unsetClient` and `isClient` work as in every hapic package (see [Instance Registry](https://hapic.tada5hi.net/guide/instance)). The default export is an `InstagramClient` with default config, created when the module loads; it is not the registry's `'default'` client.

## Errors

```typescript
import { isHttpResponseError, isNetworkError } from 'hapic';

try {
    await client.media.publish(userId, container.id);
} catch (error) {
    if (isHttpResponseError(error)) {
        // Meta's error object: { error: { message, type, code, error_subcode } }
        console.error(error.response?.status, error.response?.data);
    } else if (isNetworkError(error)) {
        console.error(error.code);
    }
}
```

- A provider failure (any status outside 200 to 299, a `3xx` included) rejects with `hapic`'s `HttpResponseError`; `error.response` keeps the status and the decoded body, so you decide whether a status means refused or unknown.
- A request without an answer (connection failure, abort, `timeout`) rejects with a `NetworkError`.
- By default a thrown error keeps no request headers or body (`stripClientError`); the long-lived token calls also drop the query string from `error.request.url`, `error.response.url` and the message.
- A client-side refusal rejects or throws an `InstagramError` with an `InstagramErrorCode`: `publishing_limit_missing` (a publishing limit answer without an entry) or `oauth2_client_invalid` (an `options.oauth2` instance that is no `InstagramOAuth2Client`, thrown by the constructor); `isInstagramError` guards it.
- Import the other guards from `hapic`. See [Error Handling](https://hapic.tada5hi.net/guide/errors).

## API

| Export | Kind | Purpose |
|---|---|---|
| `InstagramClient` | class | `hapic` client with `oauth2`, `longLivedToken`, `user`, `container`, `media`, `setToken` and `unsetToken`. |
| `InstagramOAuth2Client`, `isInstagramOAuth2Client`, `InstagramTokenAPI` | classes, function | The `OAuth2Client` on Instagram's endpoints and its code exchange. |
| `createClient`, `useClient`, `setClient`, `hasClient`, `unsetClient`, `isClient` | functions | [Client registry](#client-registry). |
| default export | `InstagramClient` | A client with default config, created on import. |
| `LongLivedTokenAPI` | class | [`exchange`, `refresh`](#oauth-and-tokens). |
| `UserAPI` | class | [`getMe`, `getPublishingLimit`](#user). |
| `ContainerAPI` | class | [`createReel`, `getStatus`](#publishing-a-reel). |
| `MediaAPI` | class | [`publish`](#publishing-a-reel), [`getOne`, `getMany`](#media). |
| `BaseAPI` | class | The base of the domain classes. |
| `ContainerStatus`, `InstagramScope` | enums | Status codes and OAuth scopes. |
| `INSTAGRAM_GRAPH_URL`, `INSTAGRAM_GRAPH_VERSION`, `INSTAGRAM_AUTHORIZATION_ENDPOINT`, `INSTAGRAM_TOKEN_ENDPOINT` | constants | The defaults. |
| `INSTAGRAM_CLIENT_INSTANCE`, `INSTAGRAM_OAUTH2_CLIENT_INSTANCE`, `INSTAGRAM_ERROR_INSTANCE` | symbols | The markers `isClient`, `isInstagramOAuth2Client` and `isInstagramError` check for. |
| `InstagramError`, `isInstagramError`, `InstagramErrorCode` | class, function, enum | Client-side refusals. |
| `Config`, `ConfigInput`, `Options` | types | Client configuration. |
| `InstagramTokenAnswer`, `LongLivedToken`, `LongLivedTokenExchangeInput`, `LongLivedTokenRefreshInput`, `LongLivedTokenCallOptions` | types | The code exchange's answer, long-lived tokens. |
| `InstagramUser`, `UserQuery`, `PublishingLimit`, `PublishingLimitQuery` | types | User reads. |
| `ReelContainerInput`, `ContainerStatusAnswer`, `Media`, `MediaQuery`, `MediaListQuery`, `MediaListResponse` | types | Reels and media. |
| `RequestCallOptions`, `BaseAPIContext` | types | The last parameter of every API method (`signal`, `timeout`, `token`) and the domain context. |

## Notes

- **Read the user id from `user.getMe()`**, not from the code exchange's `user_id`. Older answers send it as a JSON number, and an id above 2^53 loses digits in `JSON.parse`; `getMe` answers it as a string.
- **The publishing limit is documented twice.** Meta's `content_publishing_limit` reference names 50 API-published posts per 24 hours, its content publishing guide 100. Read `getPublishingLimit` (`config.quota_total`, `quota_usage`) rather than relying on either number.
- **A container expires after 24 hours.** Its status turns `EXPIRED`; create a new one.
- **No redirect is followed.** The client sets `redirect: 'manual'`, so the token never reaches a redirect target; a `3xx` rejects with an `HttpResponseError` that keeps the status.
- **The token reaches only the `baseURL` origin**, the Graph API's by default, `options.token` and a per-call token alike, and only requests without their own `Authorization` header. A custom `baseURL` receives the token, so point it only at a host you trust.
- **The long-lived token calls carry secrets in the query**, as Instagram requires. A thrown error drops the query string; a `request` hook or a log of your own still sees it.
- **Only Instagram Login.** Facebook Login's resumable upload (`upload_type=resumable`) and its Page-based endpoints are not part of this client.

## Contributing

Issues and pull requests are welcome in the [hapic repository](https://github.com/tada5hi/hapic). Commits follow [Conventional Commits](https://www.conventionalcommits.org/), which drive the changelog and the releases.

## License

Made with 💚

Published under [MIT License](./LICENSE).
