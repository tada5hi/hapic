# TikTok reference

Read before changing `packages/tiktok`.

Source of truth: [Login Kit for Web](https://developers.tiktok.com/doc/login-kit-web), [user access token](https://developers.tiktok.com/doc/oauth-get-a-user-access-token), [refresh](https://developers.tiktok.com/doc/oauth-refresh-a-user-access-token), [revoke](https://developers.tiktok.com/doc/oauth-revoke-a-user-access-token), [OAuth error handling](https://developers.tiktok.com/doc/oauth-error-handling), [query creator info](https://developers.tiktok.com/doc/content-posting-api-reference-query-creator-info), [direct post](https://developers.tiktok.com/doc/content-posting-api-reference-direct-post), [upload video (inbox)](https://developers.tiktok.com/doc/content-posting-api-reference-upload-video), [get post status](https://developers.tiktok.com/doc/content-posting-api-reference-get-video-status), [media transfer guide](https://developers.tiktok.com/doc/content-posting-api-media-transfer-guide).

## Endpoint mapping

| Upstream | This project (`packages/tiktok/src/`) |
|---|---|
| `https://www.tiktok.com/v2/auth/authorize/` (`client_key`, comma-separated `scope`) | `oauth2/authorize.ts` `TiktokAuthorizeAPI.buildURL` |
| `POST /v2/oauth/token/` `grant_type=authorization_code` | `oauth2/token.ts` `TiktokTokenAPI.createWithAuthorizationCode` (typed `TiktokTokenAnswer`) |
| `POST /v2/oauth/token/` `grant_type=refresh_token` | `oauth2/token.ts` `TiktokTokenAPI.createWithRefreshToken` |
| `POST /v2/oauth/revoke/` | `oauth2/token.ts` `TiktokTokenAPI.revoke` |
| `POST /v2/post/publish/creator_info/query/` | `domains/creator/module.ts` `getInfo` |
| `POST /v2/post/publish/video/init/` | `domains/publish/module.ts` `initDirectPost` |
| `POST /v2/post/publish/inbox/video/init/` | `domains/publish/module.ts` `initInboxUpload` |
| `POST /v2/post/publish/status/fetch/` | `domains/publish/module.ts` `getStatus` |
| `PUT <upload_url>` with `Content-Range: bytes <first>-<last>/<total>` (`206` more, `201` done; `403`, `404`, `416`) | `domains/upload/module.ts` `sendChunk` |
| Chunk rules (5 MB to 64 MB, last chunk absorbs the remainder, 1 to 1000 chunks, `total_chunk_count = floor(video_size / chunk_size)`) | `utils/chunk.ts` `chunkPlan` |

## Differences

- `TiktokOAuth2Client` (`oauth2/module.ts`) takes `@hapic/oauth2` options: `clientId` is sent as `client_key` (authorize URL, grants, revocation; never `client_id`), `extendCreateParameters` adds no `scope` (TikTok refuses one on a refresh), and `TiktokTokenAPI.call` throws a 2xx answer whose `error` is a string or an object with a `code` other than `ok`, and a token answer without `access_token`, as the OAuth error status is undocumented. A missing client key is `TiktokErrorCode.CLIENT_KEY_MISSING` before any request; an `options.oauth2` instance that is no `TiktokOAuth2Client` is `OAUTH2_CLIENT_INVALID` in the constructor.
- Every Content Posting request, the body-less `creator_info/query/` included, sends `Content-Type: application/json; charset=UTF-8`, as TikTok's reference shows.
- `BaseAPI.call` throws a 2xx answer whose `error.code` is not `ok` (e.g. `spam_risk_too_many_posts` on HTTP 200).
- `sendChunk` gets no token, not even a per-call one (the upload host is no API origin), and redacts the query of `upload_url` in errors.
- `chunkPlan` defaults to one chunk up to 64,000,000 bytes and to 10,000,000 byte chunks above; the 64,000,000 cap keeps the last chunk below 128,000,000 bytes, and a plan of one chunk for a larger video is refused (TikTok requires chunks above 64 MB).
- An unaudited client may post only `SELF_ONLY` to a private account (`unaudited_client_can_only_post_to_private_accounts`); `PULL_FROM_URL` needs a URL under a verified domain or a verified URL prefix. Neither is checked client-side.
- `publicaly_available_post_id` (TikTok's spelling) is an int64 array: `getStatus` reads the answer as text and quotes the array's numbers before `JSON.parse` (`utils/status.ts`), so the ids are strings, digit for digit.
- `client.upload` runs on a client of its own: the `request` options without `headers`, so an `Authorization` default header never reaches the upload host.
