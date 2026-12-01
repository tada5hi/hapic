---
package:
  name: "@hapic/youtube"
  summary: "YouTube client: Google OAuth, channel, playlist and video reads, and the resumable video upload."
  accent: "#f97316"
  order: 6
---

# @hapic/youtube

A client for the [YouTube Data API](https://developers.google.com/youtube/v3/docs): Google OAuth through [`@hapic/oauth2`](/packages/oauth2), reads of channels, playlist items and videos, and the [resumable upload](https://developers.google.com/youtube/v3/guides/using_resumable_upload_protocol) with streamed bodies. It extends the base [`Client`](/guide/client).

## Installation

```bash
npm install hapic @hapic/oauth2 @hapic/youtube --save
```

## Creating a client

`YoutubeClient` defaults its `baseURL` to `https://www.googleapis.com/youtube/v3/`, sets `redirect: 'manual'` and strips request headers and bodies from thrown errors (`stripClientError`). The access token goes into `options.token`, as a string or a function called before every request; `options.oauth2` takes the OAuth registration (or a ready `OAuth2Client`, used as it is).

```typescript
import { createClient } from '@hapic/youtube';

const client = createClient({
    options: {
        token: async () => tokenStore.accessToken(),
        // apiKey: 'AIza...',   sent as x-goog-api-key
        // uploadURL: 'https://www.googleapis.com/upload/youtube/v3/',
        oauth2: {
            clientId: 'my-client-id.apps.googleusercontent.com',
            clientSecret: 'my-client-secret',
            redirectUri: 'https://app.example.com/youtube/callback',
        },
    },
});
```

::: tip The token stays on YouTube
The token and the API key are attached only to requests whose origin is the `baseURL` or the upload URL; the token only when the request sets no `Authorization` header itself. A redirect is never followed: a `3xx` rejects with an `HttpResponseError`.
:::

The package exports the usual registry (`createClient`, `useClient`, `setClient`, …).

## Domain APIs

| Property | Class | Key methods |
|----------|-------|-------------|
| `client.oauth2` | `OAuth2Client` | the [`@hapic/oauth2`](/packages/oauth2) client on Google's authorization, token and revocation endpoints; a `3xx` of them rejects |
| `client.channel` | `ChannelAPI` | `getMany(query)` |
| `client.playlistItem` | `PlaylistItemAPI` | `getMany(query)` |
| `client.video` | `VideoAPI` | `getMany(query)` |
| `client.upload` | `UploadAPI` | `createSession(input)` · `send(sessionURL, body, input)` · `getStatus(sessionURL, contentLength)` |

Every method takes a last `options` argument with `signal`, `timeout` and a per-call `token`; the upload methods add `onUploadProgress`.

## Per-call token

Every method's last argument takes a `token` (string or function) for that call only. It wins over `options.token`, goes to the same origins, and is never written to `options`, so concurrent calls for different users on one client keep their tokens apart. `client.setToken(token)` and `client.unsetToken()` change `options.token`.

```typescript
await Promise.all([
    client.video.getMany({ part: 'id', id: 'v1' }, { token: userA.accessToken }),
    client.video.getMany({ part: 'id', id: 'v2' }, { token: () => userB.accessToken() }),
]);
```

## OAuth

```typescript
import { YoutubeScope } from '@hapic/youtube';

const url = client.oauth2.authorize.buildURL({
    scope: [YoutubeScope.UPLOAD, YoutubeScope.READONLY],
    state: 'af0ifjsldkj',
    access_type: 'offline',
    prompt: 'consent',
});

const token = await client.oauth2.token.createWithAuthorizationCode({ code });
```

## Reads

`part` and every array parameter are sent comma-joined; the result is YouTube's list answer (`items`, `nextPageToken`, `pageInfo`).

```typescript
const channels = await client.channel.getMany({ part: ['contentDetails'], mine: true });
const uploads = channels.items[0]?.contentDetails?.relatedPlaylists?.uploads;

const page = await client.playlistItem.getMany({ part: 'contentDetails', playlistId: uploads!, maxResults: 50 });

const videos = await client.video.getMany({
    part: ['snippet', 'status'],
    id: page.items.map((item) => item.contentDetails!.videoId),
});
```

## Resumable upload

An upload runs in three steps: `createSession` returns the session URL, `send` puts the bytes once, and `getStatus` tells you what arrived when `send` ended in doubt.

```typescript
const sessionURL = await client.upload.createSession({
    part: ['snippet', 'status'],
    resource: {
        snippet: { title: 'Release notes' },
        status: { privacyStatus: 'private' },
    },
    contentLength: size,
    contentType: 'video/mp4',
});

try {
    // a Uint8Array or a ReadableStream<Uint8Array> of exactly `size` bytes
    const video = await client.upload.send(sessionURL, body, { contentLength: size, contentType: 'video/mp4' });
} catch (error) {
    const status = await client.upload.getStatus(sessionURL, size);
    // { complete: true, video } or { complete: false, received }
}
```

- `send` sends once: it never retries and never resumes. It resolves only on `200` or `201`.
- `getStatus` reads YouTube's `308` answer and its `Range` header; a `404` (expired session) throws.
- The session URL must lie on the upload origin; another origin is refused with a `YoutubeError` (`session_url_invalid`) before anything is sent.
- Upload errors keep no query string, so the session's `upload_id` is not logged.

The [package README](https://github.com/tada5hi/hapic/tree/master/packages/youtube#readme) holds the full reference.
