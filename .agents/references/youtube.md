# YouTube reference

Read before changing `packages/youtube`.

Source of truth: [YouTube Data API reference](https://developers.google.com/youtube/v3/docs), [resumable upload protocol](https://developers.google.com/youtube/v3/guides/using_resumable_upload_protocol), Google's OAuth 2.0 endpoints (authorization `https://accounts.google.com/o/oauth2/v2/auth`, token and revocation on `https://oauth2.googleapis.com/`).

## Endpoint mapping

| Upstream | This project (`packages/youtube/src/`) |
|---|---|
| Google authorization, token, revocation endpoints | `module.ts` `createOAuth2Client`: `client.oauth2`, an `OAuth2Client` of `@hapic/oauth2` with `GOOGLE_*_ENDPOINT` (`constants.ts`) and `options.oauth2`; Google's answer fits `TokenGrantResponse`, so no subclass |
| `GET /youtube/v3/channels` | `domains/channel/module.ts` `getMany` |
| `GET /youtube/v3/playlistItems` | `domains/playlist-item/module.ts` `getMany` |
| `GET /youtube/v3/videos` | `domains/video/module.ts` `getMany` |
| `POST /upload/youtube/v3/videos?uploadType=resumable` (`X-Upload-Content-Length`, `X-Upload-Content-Type`, `Location` answer) | `domains/upload/module.ts` `createSession` |
| `PUT <session URL>` with the bytes | `domains/upload/module.ts` `send` |
| `PUT <session URL>` with `Content-Range: bytes */<size>` (`308` with `Range: bytes=0-<n>`, `200`/`201` complete, `404` expired) | `domains/upload/module.ts` `getStatus` |

## Differences

- Array query values (`part`, `id`) are sent comma-joined; `undefined` values are dropped (`domains/base.ts` `joinQuery`).
- `send` sends the whole body once and accepts only `200` or `201`; the protocol's resume of a partial upload (a `PUT` with `Content-Range: bytes <first>-<last>/<size>`) is not implemented. `getStatus` reports `received` so a caller can tell a lost answer from a lost upload.
- A session URL (from `Location` or passed in) must lie on the upload URL's origin, else `YoutubeError` `session_url_missing` / `session_url_invalid` before sending, because the token hook attaches the token to that origin.
- `apiKey` is sent as the `x-goog-api-key` header, not as the `key` query parameter.
- `access_type` and `prompt` of the consent URL pass through `authorize.buildURL` as extra parameters.
- The result types (`Channel`, `PlaylistItem`, `Video`) are partial: only the fields a consumer reads.
