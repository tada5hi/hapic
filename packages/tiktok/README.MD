<p align="center">
    <img src="./assets/logo.svg" alt="@hapic/tiktok logo" width="120" />
</p>

<h1 align="center">@hapic/tiktok</h1>

<p align="center">
    <b>Typed HTTP client for TikTok: OAuth v2 and the Content Posting API.</b><br>
    You stop computing chunk ranges, sending <code>client_key</code> where OAuth expects <code>client_id</code> and checking HTTP 200 answers for errors by hand,<br>
    and the bearer token stays on TikTok's API, never on the upload host.
</p>

<p align="center">
    <a href="https://www.npmjs.com/package/@hapic/tiktok"><img src="https://img.shields.io/npm/v/@hapic/tiktok" alt="npm version" /></a>
    <a href="https://github.com/tada5hi/hapic/actions/workflows/main.yml"><img src="https://github.com/tada5hi/hapic/actions/workflows/main.yml/badge.svg" alt="CI" /></a>
    <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License: MIT" /></a>
</p>

<p align="center">
    <a href="https://hapic.tada5hi.net/packages/tiktok"><b>Documentation</b></a>
    ·
    <a href="#why-hapictiktok">Why</a>
    ·
    <a href="#installation">Installation</a>
    ·
    <a href="#configuration">Configuration</a>
    ·
    <a href="#oauth">OAuth</a>
    ·
    <a href="#creator-info">Creator info</a>
    ·
    <a href="#posting-a-video">Posting</a>
    ·
    <a href="#chunked-upload">Chunks</a>
    ·
    <a href="#errors">Errors</a>
    ·
    <a href="#api">API</a>
    ·
    <a href="#notes">Notes</a>
</p>

---

## Why @hapic/tiktok?

TikTok's OAuth names the client id `client_key` and joins scopes with commas, and its error status is undocumented. The Content Posting API answers some refusals with HTTP 200 and an `error.code` in the body, and a file upload must be cut into chunks by rules of its own (5 MB to 64 MB, at most 1000, the last one absorbing the remainder) and sent in byte order to an upload URL that carries its own credential.

| Concern | Without it (`fetch`) | With `@hapic/tiktok` |
|---|---|---|
| **OAuth** | You build the consent URL with `client_key` and post the code, refresh and revoke forms. | `client.oauth` builds the URL and runs the grants and the revocation on `@hapic/oauth2`, with `client_key` and without `client_id`. |
| **Errors in a 200** | `response.ok` is `true` for `spam_risk_too_many_posts` or an OAuth `error` body. | A 2xx answer whose `error.code` is not `ok`, or an OAuth answer with `error`, rejects with an `HttpResponseError`, status kept. |
| **Chunk plan** | You derive `chunk_size` and `total_chunk_count` and the byte range of each chunk. | `chunkPlan(videoSize, chunkSize?)` returns the three `source_info` numbers and every inclusive range. |
| **Chunk upload** | You set `Content-Range: bytes <first>-<last>/<total>` and `Content-Length`, and tell `206` from `201`. | `upload.sendChunk(...)` sets both and resolves `{ complete }`. |
| **Token scope** | You add `Authorization` to each request and keep it off the upload host. | `options.token` goes only to `open.tiktokapis.com`; `sendChunk` sends no `Authorization`. |
| **Secrets in errors** | An error you log may carry the `Authorization` header or the upload URL's token. | Thrown errors keep no request headers or body, and a chunk error keeps no query string. |

<p align="center">
    <img src="./assets/direct-post.svg" alt="Step 1: chunkPlan splits the video size into chunks, and publish.initDirectPost posts the post info and the FILE_UPLOAD source info to v2/post/publish/video/init/; it resolves with the publish_id and an upload_url that is valid for one hour. Step 2: upload.sendChunk puts each chunk to the upload_url in byte order with Content-Range bytes start-end/total and without the Authorization header; a 206 answers complete false, more chunks are expected, a 201 answers complete true, all chunks are received, and any other status throws with the upload URL redacted. Step 3: publish.fetchStatus posts the publish_id to v2/post/publish/status/fetch/ and resolves with the status, for example PUBLISH_COMPLETE with publicaly_available_post_id or FAILED with fail_reason. Every API answer whose error.code is not ok throws, even with HTTP 200." width="100%" />
</p>

## Installation

```bash
npm install hapic @hapic/oauth2 @hapic/tiktok --save
```

- ESM only (`import`, no `require`).
- Node.js `>=22.0.0`. The client is built on `fetch`, so it also runs in browsers and workers; a streamed chunk needs a `fetch` that sends a `ReadableStream`, as Node's does.
- `hapic` and `@hapic/oauth2` are peer dependencies: `TiktokClient` extends `hapic`'s `Client` and runs its OAuth requests on an `OAuth2Client`, so install all three.

## Configuration

```typescript
import { TiktokScope, createClient } from '@hapic/tiktok';

const client = createClient({
    request: {
        timeout: 30_000,
    },
    options: {
        token: async () => tokenStore.accessToken(),
    },
    oauth: {
        clientKey: 'awxxxxxxxxxxxxxx',
        clientSecret: 'my-client-secret',
        redirectUri: 'https://app.example.com/tiktok/callback',
        scope: [TiktokScope.USER_INFO_BASIC, TiktokScope.VIDEO_PUBLISH],
    },
});
```

`createClient(config)` and `new TiktokClient(config)` take the same object:

| Key | Type | Description |
|---|---|---|
| `request` | `ClientOptionsInput` from `hapic` | Options of the underlying `hapic` client. `baseURL` defaults to `https://open.tiktokapis.com/`, `redirect` to `'manual'` and `errorTransform` to `stripClientError`; each can be overridden. All options: [The Client](https://hapic.tada5hi.net/guide/client). |
| `options` | `Options` | `token`: the user access token, or a function called before every API request. Sent as `Authorization: Bearer <token>`. |
| `oauth` | `OAuthOptions` | `clientKey`, `clientSecret`, `redirectUri`, `scope` (the consent URL's default) and the `authorizationEndpoint`, `tokenEndpoint` and `revocationEndpoint`, which default to TikTok's. |

- The token goes only to requests whose origin is the client's `baseURL`, and only when the request has no `Authorization` header of its own.
- The OAuth requests use the same `request` options without `baseURL` and `headers`, so the redirect and error defaults apply to them too.

## OAuth

```typescript
// 1. send the browser to the consent page
const url = client.oauth.buildAuthorizeURL({ state: 'af0ifjsldkj' });

// 2. in the callback, exchange the code
const token = await client.oauth.createWithAuthorizationCode({ code: 'code-from-callback' });
// { access_token, expires_in, refresh_token, refresh_expires_in, open_id, scope, token_type }

// 3. refresh: every refresh answers a new refresh token, keep it
const refreshed = await client.oauth.createWithRefreshToken(token.refresh_token);

// 4. revoke on sign-out
await client.oauth.revoke(refreshed.access_token);
```

| Method | Request |
|---|---|
| `buildAuthorizeURL(parameters?)` | `https://www.tiktok.com/v2/auth/authorize/?client_key=...&response_type=code&scope=...` |
| `createWithAuthorizationCode({ code, redirect_uri?, code_verifier? })` | `POST https://open.tiktokapis.com/v2/oauth/token/`, `grant_type=authorization_code` |
| `createWithRefreshToken(refreshToken)` | `POST .../v2/oauth/token/`, `grant_type=refresh_token` |
| `revoke(token)` | `POST https://open.tiktokapis.com/v2/oauth/revoke/` |

- Every method needs `oauth.clientKey`; without it, it throws a `TiktokError` with code `client_key_missing` before sending.
- `buildAuthorizeURL` takes `state`, `scope` (defaults to `oauth.scope`, an array joined with commas), `redirect_uri` (defaults to `oauth.redirectUri`), `disable_auto_auth` (`0` or `1`) and `code_challenge` with `code_challenge_method` (default `S256`).
- The grants send `client_key` and `client_secret` in the form body and never a `client_id` or a `scope`.
- A grant answer with an `error` field or without an `access_token`, and a revocation answer with an `error` field, reject with an `HttpResponseError`, whatever the HTTP status.
- `TiktokScope` holds `user.info.basic`, `video.publish` and `video.upload`.

## Creator info

```typescript
const creator = await client.creator.getInfo();
// { creator_username, privacy_level_options: ['PUBLIC_TO_EVERYONE', 'SELF_ONLY', ...], max_video_post_duration_sec, ... }
```

`getInfo()` sends `POST v2/post/publish/creator_info/query/` and resolves with `data` (`CreatorInfo`). TikTok asks you to query it before every direct post and to offer only the `privacy_level_options` it lists. A refusal such as `spam_risk_too_many_posts` arrives as HTTP 200 and is thrown.

## Posting a video

```typescript
import { PrivacyLevel, chunkPlan, createClient } from '@hapic/tiktok';

const client = createClient({ options: { token: 'act.token' } });

const plan = chunkPlan(bytes.length);

const init = await client.publish.initDirectPost({
    post_info: {
        privacy_level: PrivacyLevel.SELF_ONLY,
        title: 'Launch day #release',
    },
    source_info: {
        source: 'FILE_UPLOAD',
        video_size: plan.video_size,
        chunk_size: plan.chunk_size,
        total_chunk_count: plan.total_chunk_count,
    },
});

for (const { start, end } of plan.chunks) {
    await client.upload.sendChunk(init.upload_url!, bytes.subarray(start, end + 1), {
        start,
        end,
        total: plan.video_size,
        contentType: 'video/mp4',
    });
}

const status = await client.publish.fetchStatus(init.publish_id);
```

| Method | Request | Result |
|---|---|---|
| `publish.initDirectPost({ post_info, source_info })` | `POST v2/post/publish/video/init/` | `PublishInit`: `publish_id`, and `upload_url` for `FILE_UPLOAD` |
| `publish.initInboxUpload({ source_info })` | `POST v2/post/publish/inbox/video/init/` | `PublishInit`; the video lands in the creator's inbox to finish in the app |
| `publish.fetchStatus(publishId)` | `POST v2/post/publish/status/fetch/` | `PublishStatusResult`: `status`, `fail_reason`, `publicaly_available_post_id`, `uploaded_bytes`, `downloaded_bytes` |

- `post_info` (`PostInfo`): `privacy_level` (`PrivacyLevel`: `PUBLIC_TO_EVERYONE`, `MUTUAL_FOLLOW_FRIENDS`, `FOLLOWER_OF_CREATOR`, `SELF_ONLY`), `title` (up to 2200 UTF-16 code units), `disable_duet`, `disable_stitch`, `disable_comment`, `video_cover_timestamp_ms`, `brand_content_toggle`, `brand_organic_toggle`, `is_aigc`.
- `source_info` (`SourceInfo`): `{ source: 'FILE_UPLOAD', video_size, chunk_size, total_chunk_count }` or `{ source: 'PULL_FROM_URL', video_url }`. Pass the three numbers of the plan, not the plan itself: its `chunks` list is not part of the request.
- `upload_url` is valid for one hour.
- `PublishStatus`: `PROCESSING_UPLOAD`, `PROCESSING_DOWNLOAD`, `SEND_TO_USER_INBOX`, `PUBLISH_COMPLETE`, `FAILED`. The client does not poll; call `fetchStatus` again until the status is final.
- Every method resolves with the answer's `data`. An answer whose `error.code` is not `ok` rejects, with HTTP 200 as well.

## Chunked upload

### `chunkPlan`

```typescript
import { chunkPlan } from '@hapic/tiktok';

chunkPlan(30_000_000);
// { video_size: 30000000, chunk_size: 30000000, total_chunk_count: 1, chunks: [{ start: 0, end: 29999999 }] }

chunkPlan(105_000_000);
// chunk_size 10000000, total_chunk_count 10, the last chunk 90000000 to 104999999

chunkPlan(105_000_000, 50_000_000);
// chunk_size 50000000, total_chunk_count 2, the last chunk 50000000 to 104999999
```

- Without `chunkSize`, a video up to 64,000,000 bytes is one chunk, a larger one is cut into 10,000,000 byte chunks.
- A `chunkSize` must lie within 5,242,880 and 64,000,000 bytes; a video smaller than it is one chunk.
- `total_chunk_count` is `floor(videoSize / chunkSize)`, and the last chunk takes the remainder, so it is smaller than twice the chunk size (below 128,000,000 bytes).
- `chunks` holds inclusive byte ranges, in order.
- A size that is not a positive safe integer, a chunk size out of range, or more than 1000 chunks throws a `TiktokError` with code `chunk_plan_invalid`.

### `sendChunk`

```typescript
const result = await client.upload.sendChunk(
    init.upload_url!,
    bytes.subarray(0, 10_000_000),
    { start: 0, end: 9_999_999, total: plan.video_size, contentType: 'video/mp4' },
    { onUploadProgress: (event) => console.log(event.loaded, event.total) },
);
// { complete: false }
```

- Sends `PUT <uploadURL>` with the chunk as given, a `Uint8Array` or a `ReadableStream<Uint8Array>`, untransformed, and `Content-Type`, `Content-Length: end - start + 1` and `Content-Range: bytes <start>-<end>/<total>`.
- `206` resolves `{ complete: false }` (more chunks expected), `201` `{ complete: true }` (all received). Any other status throws an `HttpResponseError` (TikTok: `403` expired URL, `404` no upload task, `416` range mismatch).
- No `Authorization` header is sent: the upload host is not the API origin.
- `contentType` is one of TikTok's `video/mp4`, `video/quicktime`, `video/webm`.
- The last parameter takes `signal`, `timeout` and `onUploadProgress`.

## Client registry

`createClient`, `useClient`, `setClient`, `hasClient`, `unsetClient` and `isClient` work as in every hapic package (see [Instance Registry](https://hapic.tada5hi.net/guide/instance)). The default export is a `TiktokClient` with default config, created when the module loads; it is not the registry's `'default'` client.

## Errors

```typescript
import { isHttpResponseError, isNetworkError } from 'hapic';
import { TiktokErrorCode, isTiktokError } from '@hapic/tiktok';

try {
    await client.publish.initDirectPost(input);
} catch (error) {
    if (isHttpResponseError(error)) {
        // { error: { code: 'unaudited_client_can_only_post_to_private_accounts', message, log_id } }
        console.error(error.response?.status, error.response?.data);
    } else if (isNetworkError(error)) {
        console.error(error.code);
    } else if (isTiktokError(error) && error.code === TiktokErrorCode.CHUNK_PLAN_INVALID) {
        // refused before any request was sent
    }
}
```

- A provider failure rejects with `hapic`'s `HttpResponseError`: any status outside 200 to 299 (a `3xx` included), and a 2xx whose body is an error (`error.code` other than `ok`, an OAuth body with `error`), with its 2xx status kept. `error.response` keeps the status and the decoded body.
- A request without an answer (connection failure, abort, `timeout`) rejects with a `NetworkError`.
- A refusal before any request is sent is a `TiktokError` with a `TiktokErrorCode`: `client_key_missing` or `chunk_plan_invalid`.
- By default a thrown error keeps no request headers or body (`stripClientError`); `sendChunk` also drops the query string from `error.request.url` and from the message.
- Import the guards from `hapic`. See [Error Handling](https://hapic.tada5hi.net/guide/errors).

## API

| Export | Kind | Purpose |
|---|---|---|
| `TiktokClient` | class | `hapic` client with `oauth`, `creator`, `publish` and `upload`. |
| `createClient`, `useClient`, `setClient`, `hasClient`, `unsetClient`, `isClient` | functions | [Client registry](#client-registry). |
| default export | `TiktokClient` | A client with default config, created on import. |
| `OAuthAPI` | class | [OAuth](#oauth). |
| `CreatorAPI` | class | [`getInfo`](#creator-info). |
| `PublishAPI` | class | [`initDirectPost`, `initInboxUpload`, `fetchStatus`](#posting-a-video). |
| `UploadAPI` | class | [`sendChunk`](#sendchunk). |
| `BaseAPI` | class | The base of the domain classes. |
| `chunkPlan` | function | [The chunk plan](#chunkplan). |
| `TiktokError`, `isTiktokError`, `TiktokErrorCode` | class, function, enum | Client-side refusals. |
| `PrivacyLevel`, `SourceType`, `PublishStatus`, `TiktokScope`, `TiktokHeaderName` | enums | Request and answer values, scopes, the chunk headers. |
| `TIKTOK_API_URL`, `TIKTOK_AUTHORIZATION_ENDPOINT`, `TIKTOK_TOKEN_ENDPOINT`, `TIKTOK_REVOCATION_ENDPOINT` | constants | The defaults. |
| `TIKTOK_CLIENT_INSTANCE`, `TIKTOK_ERROR_INSTANCE` | symbols | The markers `isClient` and `isTiktokError` check for. |
| `createTokenHook`, `redactClientError` | functions | The token hook and the error redaction the client uses. |
| `Config`, `ConfigInput`, `Options`, `OAuthOptions`, `TokenProvider` | types | Client configuration. |
| `TiktokToken`, `AuthorizeURLParameters`, `AuthorizationCodeParameters`, `OAuthAPIContext` | types | OAuth. |
| `CreatorInfo`, `PostInfo`, `SourceInfo`, `DirectPostInput`, `InboxUploadInput`, `PublishInit`, `PublishStatusResult` | types | Posting. |
| `ChunkPlan`, `ChunkInput`, `ChunkResult`, `UploadCallOptions`, `RequestCallOptions`, `BaseAPIContext` | types | Chunks and call options. |

## Notes

- **An unaudited app posts privately only.** Until TikTok has audited your app for the Content Posting API, a direct post must use `SELF_ONLY` and the account must be private; anything else is refused with `unaudited_client_can_only_post_to_private_accounts`.
- **`PULL_FROM_URL` needs a verified URL prefix.** TikTok downloads only from a domain or prefix you verified for your app.
- **Some refusals arrive as HTTP 200.** The client throws them as `HttpResponseError` with the 200 status kept; read `error.response.data.error.code`.
- **`publicaly_available_post_id` is an int64** (and TikTok's spelling). `JSON.parse` may round an id above 2^53, so do not rely on its last digits.
- **No redirect is followed.** The client sets `redirect: 'manual'`, so the token never reaches a redirect target; a `3xx` rejects with an `HttpResponseError` that keeps the status.
- **The token reaches only the API origin.** `sendChunk` sends none, and a request that sets its own `Authorization` header is left as it is.
- **Each refresh answers a new refresh token.** Store it with the access token; the client keeps no tokens.
- **Send the chunks in order, once each.** The client neither retries nor resumes; after a failed chunk, read `fetchStatus` (`uploaded_bytes`) or start a new post.

## Contributing

Issues and pull requests are welcome in the [hapic repository](https://github.com/tada5hi/hapic). Commits follow [Conventional Commits](https://www.conventionalcommits.org/), which drive the changelog and the releases.

## License

Made with 💚

Published under [MIT License](./LICENSE).
