---
package:
  name: "@hapic/tiktok"
  summary: "TikTok client: OAuth v2 with client_key, creator info, direct and inbox posts, and chunked uploads."
  accent: "#84cc16"
  order: 8
---

# @hapic/tiktok

A client for TikTok's [OAuth v2](https://developers.tiktok.com/doc/oauth-get-a-user-access-token) and [Content Posting API](https://developers.tiktok.com/doc/content-posting-api-reference-direct-post): consent URL, token grants and revocation with `client_key`, creator info, direct posts and inbox uploads, the post status, and chunked file uploads. It extends the base [`Client`](/guide/client).

## Installation

```bash
npm install hapic @hapic/oauth2 @hapic/tiktok --save
```

## Creating a client

`TiktokClient` defaults its `baseURL` to `https://open.tiktokapis.com/`, sets `redirect: 'manual'` and strips request headers and bodies from thrown errors (`stripClientError`). `options.oauth2` takes the OAuth registration (`clientId` is the app's client key, sent as `client_key`) or a ready `TiktokOAuth2Client`; any other `OAuth2Client` is refused.

```typescript
import { TiktokScope, createClient } from '@hapic/tiktok';

const client = createClient({
    options: {
        token: async () => tokenStore.accessToken(),
        oauth2: {
            clientId: 'awxxxxxxxxxxxxxx',
            clientSecret: 'my-client-secret',
            redirectUri: 'https://app.example.com/tiktok/callback',
            scope: [TiktokScope.USER_INFO_BASIC, TiktokScope.VIDEO_PUBLISH],
        },
    },
});
```

## Domain APIs

| Property | Class | Key methods |
|----------|-------|-------------|
| `client.oauth2` | `TiktokOAuth2Client` | `authorize.buildURL(parameters?)` · `token.createWithAuthorizationCode(parameters)` · `token.createWithRefreshToken({ refresh_token })` · `token.revoke({ token })`: `client_key` instead of `client_id`, comma-joined scopes, no scope on a refresh, `TiktokTokenAnswer` typed with `open_id`, a `3xx` rejected |
| `client.creator` | `CreatorAPI` | `getInfo()` |
| `client.publish` | `PublishAPI` | `initDirectPost(input)` · `initInboxUpload(input)` · `getStatus(publishId)` |
| `client.upload` | `UploadAPI` | `sendChunk(uploadURL, chunk, input)` |

Every method of `creator`, `publish` and `upload` takes a last `options` argument with `signal`, `timeout` and a per-call `token` (`sendChunk` also `onUploadProgress`; no token ever reaches the upload host). The `oauth2` methods take `@hapic/oauth2`'s options instead, without a `token`.

## Per-call token

Every method of `creator`, `publish` and `upload` takes a `token` (string or function) in its last argument, for that call only. It wins over `options.token`, goes to the same origins, and is never written to `options`, so concurrent calls for different users on one client keep their tokens apart. `client.setToken(token)` and `client.unsetToken()` change `options.token`.

```typescript
await Promise.all([
    client.creator.getInfo({ token: userA.accessToken }),
    client.creator.getInfo({ token: () => userB.accessToken() }),
]);
```

::: tip Refusals in a 200
TikTok answers some refusals with HTTP 200 and an `error.code` other than `ok` (e.g. `spam_risk_too_many_posts`), and its OAuth error status is undocumented. The client throws both as an `HttpResponseError` with the 2xx status kept.
:::

## Posting a video

`chunkPlan(videoSize, chunkSize?)` computes TikTok's chunk numbers (5 MB to 64 MB chunks, at most 1000, the last one absorbing the remainder, two at least above 64 MB) and the byte range of every chunk.

```typescript
import { PrivacyLevel, chunkPlan } from '@hapic/tiktok';

const plan = chunkPlan(bytes.length);

const init = await client.publish.initDirectPost({
    post_info: { privacy_level: PrivacyLevel.SELF_ONLY, title: 'Launch day' },
    source_info: {
        source: 'FILE_UPLOAD',
        video_size: plan.video_size,
        chunk_size: plan.chunk_size,
        total_chunk_count: plan.total_chunk_count,
    },
});

for (const { start, end } of plan.chunks) {
    // 206: { complete: false }, 201: { complete: true }
    await client.upload.sendChunk(init.upload_url!, bytes.subarray(start, end + 1), {
        start, end, total: plan.video_size, contentType: 'video/mp4',
    });
}

const status = await client.publish.getStatus(init.publish_id);
```

- `sendChunk` sends no `Authorization` header (the upload host is not the API origin) and drops the upload URL's query string from a thrown error.
- `upload_url` is valid for one hour; `PULL_FROM_URL` needs a URL prefix verified for your app.

::: warning Unaudited apps post privately
Until TikTok audits your app for the Content Posting API, a direct post must be `SELF_ONLY` to a private account; anything else is refused with `unaudited_client_can_only_post_to_private_accounts`.
:::

The [package README](https://github.com/tada5hi/hapic/tree/master/packages/tiktok#readme) holds the full reference.
