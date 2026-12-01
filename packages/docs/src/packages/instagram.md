---
package:
  name: "@hapic/instagram"
  summary: "Instagram API with Instagram Login: OAuth, long-lived tokens, Reel publishing and media reads."
  accent: "#ec4899"
  order: 7
---

# @hapic/instagram

A client for the [Instagram API with Instagram Login](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/business-login): OAuth through [`@hapic/oauth2`](/packages/oauth2), long-lived tokens, the publishing limit, [Reel containers and publishing](https://developers.facebook.com/docs/instagram-platform/content-publishing), and media reads. It extends the base [`Client`](/guide/client).

## Installation

```bash
npm install hapic @hapic/oauth2 @hapic/instagram --save
```

## Creating a client

`InstagramClient` defaults its `baseURL` to `https://graph.instagram.com/` and every path to the Graph API version `v27.0`; it sets `redirect: 'manual'` and strips request headers and bodies from thrown errors (`stripClientError`).

```typescript
import { createClient } from '@hapic/instagram';

const client = createClient({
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
```

The token is attached only to requests to the client's `baseURL` origin (the Graph API's unless you set another, so set only one you trust), and only when the request sets no `Authorization` header itself.

## Domain APIs

| Property | Class | Key methods |
|----------|-------|-------------|
| `client.oauth2` | `InstagramOAuth2Client` | an [`@hapic/oauth2`](/packages/oauth2) client on Instagram's consent and token endpoints; the code exchange is unwrapped and typed with `user_id`, a `3xx` rejects |
| `client.longLivedToken` | `LongLivedTokenAPI` | `exchange({ access_token, client_secret })` · `refresh({ access_token })` |
| `client.user` | `UserAPI` | `getMe(query?)` · `getPublishingLimit(userId, query?)` |
| `client.container` | `ContainerAPI` | `createReel(userId, input)` · `getStatus(containerId)` |
| `client.media` | `MediaAPI` | `publish(userId, creationId)` · `getOne(mediaId, query?)` · `getMany(userId, query?)` |

Every API method takes a last `options` argument with `signal`, `timeout` and a per-call `token`; the long-lived token methods take `signal` and `timeout` only, as their token is in their input.

## Per-call token

Every method's last argument takes a `token` (string or function) for that call only. It wins over `options.token`, goes to the same origins, and is never written to `options`, so concurrent calls for different users on one client keep their tokens apart. `client.setToken(token)` and `client.unsetToken()` change `options.token`.

```typescript
await Promise.all([
    client.user.getMe({}, { token: userA.accessToken }),
    client.user.getMe({}, { token: () => userB.accessToken() }),
]);
```

## Sign-in

```typescript
import { InstagramScope } from '@hapic/instagram';

const url = client.oauth2.authorize.buildURL({
    scope: [InstagramScope.BUSINESS_BASIC, InstagramScope.BUSINESS_CONTENT_PUBLISH].join(','),
    state: 'af0ifjsldkj',
});

const short = await client.oauth2.token.createWithAuthorizationCode({ code }); // InstagramTokenAnswer
const long = await client.longLivedToken.exchange({ access_token: short.access_token, client_secret: 'my-app-secret' });

client.setToken(long.access_token); // and store it with its expires_in

const me = await client.user.getMe(); // read user_id here, as a string
```

The code exchange's `{ data: [...] }` answer is unwrapped to the token. The long-lived token calls carry the secret and the token in the query string, as Instagram requires; they run on a client of their own without the token, reject a `3xx`, and a thrown error keeps no query string.

## Publishing a Reel

```typescript
import { ContainerStatus } from '@hapic/instagram';

const container = await client.container.createReel(me.user_id!, {
    video_url: 'https://cdn.example.com/reels/launch.mp4',
    caption: 'Launch day',
});

let status = await client.container.getStatus(container.id);

while (status.status_code === ContainerStatus.IN_PROGRESS) {
    await new Promise((resolve) => setTimeout(resolve, 10_000));
    status = await client.container.getStatus(container.id);
}

if (status.status_code === ContainerStatus.FINISHED) {
    const media = await client.media.publish(me.user_id!, container.id);
}
```

::: warning Limits
A container expires after 24 hours. Meta documents the publishing limit as 50 API-published posts per 24 hours in the `content_publishing_limit` reference and as 100 in the content publishing guide; read `user.getPublishingLimit(userId)` for the quota of your account.
:::

The [package README](https://github.com/tada5hi/hapic/tree/master/packages/instagram#readme) holds the full reference.
