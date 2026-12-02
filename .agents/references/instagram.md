# Instagram reference

Read before changing `packages/instagram`.

Source of truth: [Business Login for Instagram](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/business-login), [content publishing](https://developers.facebook.com/docs/instagram-platform/content-publishing), [`content_publishing_limit`](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/content_publishing_limit).

## Endpoint mapping

| Upstream | This project (`packages/instagram/src/`) |
|---|---|
| `https://www.instagram.com/oauth/authorize` | `oauth2/module.ts` `InstagramOAuth2Client`: `client.oauth2.authorize.buildURL` (`INSTAGRAM_AUTHORIZATION_ENDPOINT`) |
| `POST https://api.instagram.com/oauth/access_token`, answer `{ data: [{ access_token, user_id, permissions }] }` | `oauth2/token.ts` `InstagramTokenAPI.createWithAuthorizationCode` (typed `InstagramTokenAnswer`); its `call` unwraps with `oauth2/utils.ts` `unwrapTokenAnswer` |
| `GET graph.instagram.com/access_token?grant_type=ig_exchange_token&client_secret&access_token` | `domains/long-lived-token/module.ts` `exchange` |
| `GET graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token` | `domains/long-lived-token/module.ts` `refresh` |
| `GET /<version>/me` | `domains/user/module.ts` `getMe` (query `{ fields? }`) |
| `GET /<version>/<IG_ID>/content_publishing_limit?fields=quota_usage,config` | `domains/user/module.ts` `getPublishingLimit` (returns `data[0]`) |
| `POST /<version>/<IG_ID>/media` with `media_type=REELS`, `video_url` | `domains/container/module.ts` `createReel` |
| `GET /<version>/<container>?fields=status_code` | `domains/container/module.ts` `getStatus` |
| `POST /<version>/<IG_ID>/media_publish` with `creation_id` | `domains/media/module.ts` `publish` |
| `GET /<version>/<media>`, `GET /<version>/<IG_ID>/media` | `domains/media/module.ts` `getOne` (query `{ fields? }`), `getMany` |

## Differences

- `InstagramClient` runs `LongLivedTokenAPI` on a client of its own (the `request` options without `headers`, so the Graph API `baseURL`, no token hook); a standalone `LongLivedTokenAPI` builds such a client from request options too, but uses a passed client as it is (with its headers and hooks). It rejects a 3xx through `BaseAPI.call` and redacts the query from thrown errors (`redactClientError` from `hapic`), as both calls carry secrets in the query string. Its methods take no per-call `token` (`LongLivedTokenCallOptions`).
- An `options.oauth2` instance must be an `InstagramOAuth2Client` (else `InstagramErrorCode.OAUTH2_CLIENT_INVALID` in the constructor), so the unwrap always applies.
- The code exchange's `user_id` may be a JSON number above 2^53 in older answers; `getMe` is the documented way to read the id.
- The publishing limit: the `content_publishing_limit` reference names 50 API-published posts per 24 hours, the content publishing guide 100. The package decides neither; callers read `getPublishingLimit`.
- Containers expire after 24 hours (`ContainerStatus.EXPIRED`).
- Resumable upload (`upload_type=resumable`, `rupload.facebook.com`) is Facebook Login only and not implemented.
- `getPublishingLimit` throws an `InstagramError` (`InstagramErrorCode.PUBLISHING_LIMIT_MISSING`, `error/`) when `data` holds no entry.
