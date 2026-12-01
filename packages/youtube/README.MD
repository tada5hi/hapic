<p align="center">
    <img src="./assets/logo.svg" alt="@hapic/youtube logo" width="120" />
</p>

<h1 align="center">@hapic/youtube</h1>

<p align="center">
    <b>Typed HTTP client for YouTube: OAuth, the Data API reads and the resumable video upload.</b><br>
    You stop wiring Google's OAuth endpoints, joining <code>part</code> lists and parsing <code>308</code> and <code>Range</code> headers by hand,<br>
    and the bearer token goes to the YouTube API origins only, never to a redirect target or another host.
</p>

<p align="center">
    <a href="https://www.npmjs.com/package/@hapic/youtube"><img src="https://img.shields.io/npm/v/@hapic/youtube" alt="npm version" /></a>
    <a href="https://github.com/tada5hi/hapic/actions/workflows/main.yml"><img src="https://github.com/tada5hi/hapic/actions/workflows/main.yml/badge.svg" alt="CI" /></a>
    <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License: MIT" /></a>
</p>

<p align="center">
    <a href="https://hapic.tada5hi.net/packages/youtube"><b>Documentation</b></a>
    ·
    <a href="#why-hapicyoutube">Why</a>
    ·
    <a href="#installation">Installation</a>
    ·
    <a href="#configuration">Configuration</a>
    ·
    <a href="#oauth">OAuth</a>
    ·
    <a href="#reads">Reads</a>
    ·
    <a href="#resumable-upload">Upload</a>
    ·
    <a href="#errors">Errors</a>
    ·
    <a href="#api">API</a>
    ·
    <a href="#notes">Notes</a>
</p>

---

## Why @hapic/youtube?

Uploading a video to YouTube with plain `fetch` takes more than one request: you start a resumable session, take its URL from the `Location` header, `PUT` the bytes, and when the answer never arrives you ask the session how much it has received, an answer that comes back as `308` with a `Range` header. On top of that come Google's OAuth endpoints, comma-joined `part` lists, a check of `response.ok` after every call, and the care that the access token is not sent along a redirect.

| Concern | Without it (`fetch`) | With `@hapic/youtube` |
|---|---|---|
| **OAuth** | You build the consent URL and post the code and refresh grants to Google's endpoints. | `client.oauth2` is an `OAuth2Client` of `@hapic/oauth2` with Google's authorization, token and revocation endpoints set; a `3xx` of those endpoints rejects. |
| **Token scope** | You add `Authorization` to each request and keep it off other hosts. | `options.token` (a string or a function) is attached only to requests to the API origin and the upload origin, and only when the request sets no `Authorization` itself. |
| **Many users, one client** | You create a client per user, or pass headers around. | Every method takes a per-call `token`, which wins over `options.token` for that call only; concurrent calls for different users do not interfere. |
| **Redirects** | `fetch` follows a redirect and sends your headers along. | `redirect: 'manual'`: a `3xx` is never followed and rejects with an `HttpResponseError`. |
| **Upload session** | You read `Location`, set `X-Upload-Content-Length` and `X-Upload-Content-Type`, and check the session URL. | `upload.createSession(...)` returns the session URL and refuses one on another origin. |
| **Upload status** | You send `Content-Range: bytes */<size>` and parse `308` and `Range: bytes=0-<n>`. | `upload.getStatus(...)` resolves `{ complete: true, video }` or `{ complete: false, received }`. |
| **Secrets in errors** | An error you log may carry the `Authorization` header or the session URL with its `upload_id`. | Thrown errors keep no request headers or body, and upload errors keep no query string. |
| **Error statuses** | `fetch` resolves on a 4xx or 5xx; you check `response.ok`. | Every status outside 200 to 299 rejects with an `HttpResponseError` that keeps the status and the decoded body. |

```typescript
import { createClient } from '@hapic/youtube';

const client = createClient({
    options: { token: async () => readAccessToken() },
});

const sessionURL = await client.upload.createSession({
    part: ['snippet', 'status'],
    resource: {
        snippet: { title: 'Release notes' },
        status: { privacyStatus: 'private' },
    },
    contentLength: bytes.length,
    contentType: 'video/mp4',
});

const video = await client.upload.send(sessionURL, bytes, {
    contentLength: bytes.length,
    contentType: 'video/mp4',
});
```

## Installation

```bash
npm install hapic @hapic/oauth2 @hapic/youtube --save
```

- ESM only (`import`, no `require`).
- Node.js `>=22.0.0`. The client is built on `fetch`, so it also runs in browsers and workers; a streamed upload body needs a `fetch` that sends a `ReadableStream`, as Node's does.
- `hapic` and `@hapic/oauth2` are peer dependencies: `YoutubeClient` extends `hapic`'s `Client` and holds an `OAuth2Client`, so install all three.

## Configuration

```typescript
import { createClient } from '@hapic/youtube';

const client = createClient({
    request: {
        timeout: 30_000,
    },
    options: {
        token: async () => tokenStore.accessToken(),
        oauth2: {
            clientId: 'my-client-id.apps.googleusercontent.com',
            clientSecret: 'my-client-secret',
            redirectUri: 'https://app.example.com/youtube/callback',
        },
    },
});

client.setToken('ya29.other-token'); // replaces options.token
client.unsetToken();                  // removes it
```

`createClient(config)` and `new YoutubeClient(config)` take the same object:

| Key | Type | Description |
|---|---|---|
| `request` | `ClientOptionsInput` from `hapic` | Options of the underlying `hapic` client. `baseURL` defaults to `https://www.googleapis.com/youtube/v3/`, `redirect` to `'manual'` and `errorTransform` to `stripClientError`; each can be overridden. All options: [The Client](https://hapic.tada5hi.net/guide/client). |
| `options` | `Options` | The token, the OAuth2 registration, the API key and the upload URL, see below. |

`options` (`Options`):

| Option | Type | Description |
|---|---|---|
| `token` | `BearerToken` (`string \| () => string \| Promise<string>`) | The OAuth access token, or a function called before every API request (for a token you refresh). Sent as `Authorization: Bearer <token>`. `setToken(token)` and `unsetToken()` change it. |
| `oauth2` | `Options` of `@hapic/oauth2`, or an `OAuth2Client` | Your client registration (`clientId`, `clientSecret`, `redirectUri`, `scope`). The Google endpoints are set; a value you pass replaces them. A ready `OAuth2Client` is used as it is. |
| `apiKey` | `string` | An API key, sent as `x-goog-api-key` to the same origins as the token. |
| `uploadURL` | `string` | Base URL of the upload API. Default `https://www.googleapis.com/upload/youtube/v3/`. |

- The token and the API key go only to requests whose origin is the client's `baseURL` or the upload URL; the token only when the request has no `Authorization` header of its own.
- `options` is one object shared by all domain objects and read on every request, so a change applies from the next request on.
- The inner `client.oauth2` gets the same `request` options without `baseURL` and `headers`, so the redirect and error defaults apply to the token requests too. It never gets the token.

### Per-call token

Every method's last parameter takes a `token` (string or function) for that call only:

```typescript
const client = createClient();

const [mine, theirs] = await Promise.all([
    client.channel.getMany({ part: 'id', mine: true }, { token: userA.accessToken }),
    client.channel.getMany({ part: 'id', mine: true }, { token: () => userB.accessToken() }),
]);
```

- Precedence: the per-call token, then `options.token`, then none. An empty per-call token sends no `Authorization`.
- It goes to the same origins as `options.token` and is never written to `options`, so concurrent calls for different users on one client keep their tokens apart.

## OAuth

`client.oauth2` is an [`OAuth2Client`](https://hapic.tada5hi.net/packages/oauth2) on Google's endpoints. `YoutubeScope` holds the YouTube scopes.

```typescript
import { YoutubeScope, createClient } from '@hapic/youtube';

const client = createClient({
    options: {
        oauth2: {
            clientId: 'my-client-id.apps.googleusercontent.com',
            clientSecret: 'my-client-secret',
            redirectUri: 'https://app.example.com/youtube/callback',
        },
    },
});

// 1. send the browser to the consent page
const url = client.oauth2.authorize.buildURL({
    scope: [YoutubeScope.UPLOAD, YoutubeScope.READONLY],
    state: 'af0ifjsldkj',
    access_type: 'offline',
    prompt: 'consent',
});

// 2. in the callback, exchange the code
const token = await client.oauth2.token.createWithAuthorizationCode({ code: 'code-from-callback' });

// 3. later, refresh
const refreshed = await client.oauth2.token.createWithRefreshToken({
    refresh_token: token.refresh_token!,
});
```

| Constant | Value |
|---|---|
| `GOOGLE_AUTHORIZATION_ENDPOINT` | `https://accounts.google.com/o/oauth2/v2/auth` |
| `GOOGLE_TOKEN_ENDPOINT` | `https://oauth2.googleapis.com/token` |
| `GOOGLE_REVOCATION_ENDPOINT` | `https://oauth2.googleapis.com/revoke` |
| `YoutubeScope.UPLOAD` | `https://www.googleapis.com/auth/youtube.upload` |
| `YoutubeScope.READONLY` | `https://www.googleapis.com/auth/youtube.readonly` |
| `YoutubeScope.YOUTUBE` | `https://www.googleapis.com/auth/youtube` |

- `access_type: 'offline'` and `prompt: 'consent'` are Google parameters; `buildURL` passes any key it does not know as is. Google returns a refresh token only with `access_type: 'offline'`.
- The client does not store tokens: put the access token into `options.token` (`client.setToken(...)`), return it from the function, or pass it per call yourself.
- Any status outside 200 to 299, a `3xx` of the token or revocation endpoint included, rejects with an `HttpResponseError` that keeps no header, body or client secret.
- Every other method of `@hapic/oauth2` (`token.revoke`, PKCE parameters, the client authentication options) works as documented in its [README](https://github.com/tada5hi/hapic/tree/master/packages/oauth2#readme).

## Reads

Three domain objects read the Data API, each with one `getMany(query, options?)` method that resolves with the list answer (`ListResponse<T>`: `kind`, `etag`, `items`, and `nextPageToken`, `prevPageToken`, `pageInfo` when YouTube sends them).

```typescript
import { createClient } from '@hapic/youtube';

const client = createClient({ options: { token: 'ya29.token' } });

// the channel of the token and its uploads playlist
const channels = await client.channel.getMany({
    part: ['snippet', 'contentDetails'],
    mine: true,
});

const uploads = channels.items[0]?.contentDetails?.relatedPlaylists?.uploads;

// the newest uploads, page by page
const page = await client.playlistItem.getMany({
    part: 'contentDetails',
    playlistId: uploads!,
    maxResults: 50,
});

// details of those videos
const videos = await client.video.getMany({
    part: ['snippet', 'contentDetails', 'status'],
    id: page.items.map((item) => item.contentDetails!.videoId),
});
```

| Property | Method | Request | Query (`ListQueryBase` plus) |
|---|---|---|---|
| `client.channel` | `getMany(query)` | `GET channels` | `id?: string \| string[]`, `mine?: boolean` |
| `client.playlistItem` | `getMany(query)` | `GET playlistItems` | `playlistId: string` |
| `client.video` | `getMany(query)` | `GET videos` | `id: string \| string[]` |

- Every query takes `part` (`string \| string[]`, required), `maxResults` and `pageToken`.
- The second parameter takes `signal`, `timeout` and a per-call `token`.
- Arrays are sent comma-joined (`part: ['snippet', 'status']` becomes `part=snippet,status`); `undefined` values are left out.
- The result types (`Channel`, `PlaylistItem`, `Video`) describe the fields this package reads. YouTube returns the parts you request and nothing else.

## Resumable upload

<p align="center">
    <img src="./assets/resumable-upload.svg" alt="Step 1: upload.createSession posts the video resource with uploadType=resumable and the X-Upload-Content-Length and X-Upload-Content-Type headers, and resolves with the session URL from the Location header, which must lie on the upload origin. Step 2: upload.send puts the bytes, a Uint8Array or a ReadableStream, to the session URL once; a 200 or 201 resolves with the Video, any other status or a network error throws, and send never resumes. Step 3: when send ends in doubt, upload.getStatus puts an empty body with Content-Range bytes */length; a 200 or 201 answers complete true with the video, a 308 answers complete false with the number of bytes received, and a 404 for an expired session or any other status throws." width="100%" />
</p>

### `createSession`

```typescript
const sessionURL = await client.upload.createSession({
    part: ['snippet', 'status'],
    resource: {
        snippet: { title: 'Release notes', description: 'What changed', tags: ['release'] },
        status: { privacyStatus: 'private', selfDeclaredMadeForKids: false },
    },
    contentLength: 52_428_800,
    contentType: 'video/mp4',
    notifySubscribers: false,
});
```

- Sends `POST <uploadURL>videos?uploadType=resumable&part=...` with the `resource` as JSON and `X-Upload-Content-Length` and `X-Upload-Content-Type` from `contentLength` and `contentType`.
- Resolves with the session URL from the `Location` header. A missing `Location` throws a `YoutubeError` with code `session_url_missing`, a `Location` on another origin than the upload URL one with `session_url_invalid`.
- `resource` (`VideoInsertResource`) holds `snippet`, `status` (`privacyStatus`, `selfDeclaredMadeForKids`, `containsSyntheticMedia`, `publishAt`) and `paidProductPlacementDetails`.

### `send`

```typescript
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { Readable } from 'node:stream';

const { size } = await stat('release-notes.mp4');

const video = await client.upload.send(
    sessionURL,
    Readable.toWeb(createReadStream('release-notes.mp4')) as ReadableStream<Uint8Array>,
    { contentLength: size, contentType: 'video/mp4' },
    { onUploadProgress: (event) => console.log(event.loaded, event.total) },
);
```

- Sends `PUT <sessionURL>` with the body as given, a `Uint8Array` or a `ReadableStream<Uint8Array>`, and `Content-Length` and `Content-Type` from the input. The body is not transformed, so a `Uint8Array` arrives byte for byte.
- A stream is sent as it is read, without buffering the file. Its `contentLength` must be its exact byte count.
- Resolves with the `Video` on a `200` or `201`. Any other status, a `308` included, throws an `HttpResponseError`; a dropped connection or a timeout throws a `NetworkError`.
- `send` sends once. It never retries and never resumes a partial upload.
- The last parameter takes `signal`, `timeout`, `onUploadProgress` and a per-call `token`.

### `getStatus`

```typescript
import { isNetworkError } from 'hapic';

try {
    await client.upload.send(sessionURL, bytes, { contentLength: bytes.length, contentType: 'video/mp4' });
} catch (error) {
    if (isNetworkError(error)) {
        const status = await client.upload.getStatus(sessionURL, bytes.length);

        if (status.complete) {
            console.log('uploaded after all', status.video.id);
        } else {
            console.log(`${status.received} of ${bytes.length} bytes arrived`);
        }
    } else {
        throw error;
    }
}
```

- Sends `PUT <sessionURL>` with `Content-Length: 0` and `Content-Range: bytes */<contentLength>`.
- `200` or `201` resolves `{ complete: true, video }`. `308` resolves `{ complete: false, received }`, where `received` is one more than the last byte of the `Range` header (`bytes=0-999` gives `1000`) and `0` without one.
- A `404` (the session expired) and any other status throw an `HttpResponseError`.
- This is how you resolve a doubt after `send` fails: the video may have arrived even when the answer did not.

## Client registry

```typescript
import { createClient, setClient, useClient } from '@hapic/youtube';

setClient(createClient({ options: { token: 'ya29.token' } }));

// anywhere else
const client = useClient();
```

| Function | Behaviour |
|---|---|
| `createClient(config?)` | Returns a new `YoutubeClient`. Does not register it. |
| `useClient(key?)` | Returns the client registered under `key` (default `'default'`); on first use it creates and registers one with default config. |
| `setClient(client, key?)` | Registers `client` under `key` and returns it. |
| `hasClient(key?)`, `unsetClient(key?)` | Check or remove the client under `key`. |
| `isClient(value)` | `true` for a `YoutubeClient`, also one from another copy of the package. |

The default export is a `YoutubeClient` with default config, created when the module loads; it is not the registry's `'default'` client. More in [Instance Registry](https://hapic.tada5hi.net/guide/instance).

## Errors

```typescript
import { isHttpResponseError, isNetworkError } from 'hapic';
import { createClient, isYoutubeError } from '@hapic/youtube';

const client = createClient({ options: { token: 'ya29.token' } });

try {
    await client.video.getMany({ part: 'status', id: 'dQw4w9WgXcQ' });
} catch (error) {
    if (isHttpResponseError(error)) {
        console.error(error.response?.status, error.response?.data);
    } else if (isNetworkError(error)) {
        console.error(error.code);
    } else if (isYoutubeError(error)) {
        console.error(error.code);
    }
}
```

- A provider failure (any status outside 200 to 299, a `3xx` included) rejects with `hapic`'s `HttpResponseError`; `error.response` keeps the status and the decoded body, so you decide whether a status means refused or unknown.
- A request without an answer (connection failure, abort, `timeout`) rejects with a `NetworkError`.
- A client-side refusal is a `YoutubeError` with a `YoutubeErrorCode`. `send` and `getStatus` throw `session_url_invalid` for a session URL off the upload origin before any request is sent. `createSession` throws `session_url_missing` or `session_url_invalid` after its request, when the answer carries no `Location` or one off the upload origin.
- By default a thrown error keeps no request headers or body (`stripClientError`); the upload methods also drop the query string from `error.request.url`, `error.response.url` and the message, so the `upload_id` of a session URL is not logged.
- Import the guards (`isHttpResponseError`, `isNetworkError`, `isClientError`) from `hapic`. See [Error Handling](https://hapic.tada5hi.net/guide/errors).

## API

| Export | Kind | Purpose |
|---|---|---|
| `YoutubeClient` | class | `hapic` client with `oauth2`, `channel`, `playlistItem`, `upload`, `video`, `setToken` and `unsetToken`. |
| `createClient`, `useClient`, `setClient`, `hasClient`, `unsetClient`, `isClient` | functions | [Client registry](#client-registry). |
| default export | `YoutubeClient` | A client with default config, created on import. |
| `ChannelAPI`, `PlaylistItemAPI`, `VideoAPI` | classes | [Reads](#reads). |
| `UploadAPI` | class | [`createSession`](#createsession), [`send`](#send), [`getStatus`](#getstatus). |
| `BaseAPI` | class | The base of the domain classes. |
| `YoutubeError`, `isYoutubeError`, `YoutubeErrorCode` | class, function, enum | Client-side refusals. |
| `YoutubeScope` | enum | OAuth scopes. |
| `YoutubeHeaderName` | enum | The header names the upload uses, and `x-goog-api-key`. |
| `YOUTUBE_API_URL`, `YOUTUBE_UPLOAD_URL`, `GOOGLE_AUTHORIZATION_ENDPOINT`, `GOOGLE_TOKEN_ENDPOINT`, `GOOGLE_REVOCATION_ENDPOINT` | constants | The default URLs. |
| `YOUTUBE_CLIENT_INSTANCE`, `YOUTUBE_ERROR_INSTANCE` | symbols | The markers `isClient` and `isYoutubeError` check for. |
| `Config`, `ConfigInput`, `Options` | types | Client configuration. |
| `Channel`, `ChannelListQuery`, `PlaylistItem`, `PlaylistItemListQuery`, `Video`, `VideoListQuery`, `ListResponse`, `ListQueryBase` | types | Reads. |
| `UploadSessionInput`, `VideoInsertResource`, `UploadBodyInput`, `UploadStatus`, `UploadCallOptions`, `RequestCallOptions`, `BaseAPIContext` | types | Upload and call options (`signal`, `timeout`, `token`; uploads also `onUploadProgress`). |

## Notes

- **No redirect is followed.** The client sets `redirect: 'manual'`, so the token never reaches a redirect target; a `3xx` rejects with an `HttpResponseError` that keeps the status. Only `getStatus` reads a `308`, as the upload protocol's answer.
- **The token reaches only the API origins**: the `baseURL` origin and the upload URL origin, `options.token` and a per-call token alike. A request that sets its own `Authorization` header is left as it is.
- **The session URL gets the token.** It lies on the upload origin (anything else is refused), so `send` and `getStatus` carry the token like the other calls.
- **`send` sends once and never resumes.** After a network error or a timeout, call `getStatus` to learn whether the video arrived. The package has no method to send the remaining bytes of a partial upload.
- **A stream body needs its exact `contentLength`.** It is sent as `Content-Length`, so the stream must yield exactly that many bytes. A stream that errors midway rejects the call with a `NetworkError`.
- **The session URL must stay on the upload origin.** `createSession` refuses a `Location` on another origin, and `send` and `getStatus` refuse such a URL before sending, because the token goes along.
- **Errors keep no secrets.** No request headers or body by default, and no query string on upload errors. A `request.errorTransform` you set replaces the default for the API reads.
- **The result types are partial.** They name the fields this package reads; YouTube's answer holds whatever the requested parts contain.

## Contributing

Issues and pull requests are welcome in the [hapic repository](https://github.com/tada5hi/hapic). Commits follow [Conventional Commits](https://www.conventionalcommits.org/), which drive the changelog and the releases.

## License

Made with 💚

Published under [MIT License](./LICENSE).
