# Headers & Authorization

A client keeps a set of **default headers** that are merged into every request. You manage them with chainable setters, and there are dedicated helpers for the common authorization schemes.

## Default headers

```typescript
const client = createClient({
    headers: { accept: 'application/json' },
});

client
    .setHeader('accept', 'application/json')
    .setHeader('x-tenant', 'acme');

client.getHeader('accept');   // 'application/json'
client.unsetHeader('x-tenant');
client.unsetHeaders();        // remove every default header
```

Header names are case-insensitive (they go through a `Headers` object). Per-request headers passed in a method's `config` are merged on top of the defaults, and win on conflicts:

```typescript
// overrides `accept` for just this call
await client.get('report.csv', { headers: { accept: 'text/csv' } });
```

The exported `HeaderName` enum holds the few names hapic itself uses:

```typescript
import { HeaderName } from 'hapic';

HeaderName.ACCEPT;        // 'accept'
HeaderName.AUTHORIZATION; // 'authorization'
HeaderName.CONTENT_TYPE;  // 'content-type'
```

## Authorization helpers

Rather than format an `Authorization` header by hand, pass a typed descriptor to `setAuthorizationHeader`. hapic serializes it correctly and sets the header for every upcoming request.

### Bearer

```typescript
client.setAuthorizationHeader({
    type: 'Bearer',
    token: '<access-token>',
});
// Authorization: Bearer <access-token>
```

### Basic

```typescript
client.setAuthorizationHeader({
    type: 'Basic',
    username: 'admin',
    password: 'secret',
});
// Authorization: Basic YWRtaW46c2VjcmV0   (base64 of "admin:secret")
```

### API key

The `API-Key` and `X-API-Key` types both carry a `key`:

```typescript
client.setAuthorizationHeader({
    type: 'X-API-Key',
    key: '<api-key>',
});
```

### Reading & clearing

```typescript
client.getAuthorizationHeader();    // the raw header string, or undefined
client.unsetAuthorizationHeader();  // remove it
```

All three setters return `this`, so they chain with the other header methods.

## The `AuthorizationHeader` type

The descriptor is a discriminated union, exported for reuse:

```typescript
import type { AuthorizationHeader } from 'hapic';

type AuthorizationHeader =
    | { type: 'Basic'; username: string; password: string }
    | { type: 'Bearer'; token: string }
    | { type: 'API-Key' | 'X-API-Key'; key: string };
```

This same descriptor shape is accepted by several service clients (for example `@hapic/oauth2`'s `userInfo.get(header)` and the token request options), so you can build one auth object and pass it around.

## Setting auth per request, or in a hook

`setAuthorizationHeader` sets a **default**. For one-off auth, pass an `authorization` header in the request config; to compute auth dynamically (refresh tokens, signing), set it from a [request hook](/guide/hooks):

```typescript
client.on('request', (options) => {
    options.headers.set('authorization', `Bearer ${currentToken()}`);
    return options;
});
```

## A bearer token for the API origins only

A hook like the one above sends the token to every URL the client requests, an absolute URL of another host included. `createBearerTokenHook` sends it only to the origins you list:

```typescript
import { createBearerTokenHook, createClient } from 'hapic';
import type { BearerToken } from 'hapic';

const options: { token?: BearerToken } = { token: () => store.accessToken() };
const client = createClient({ baseURL: 'https://api.example.com/v1/', redirect: 'manual' });

client.on('request', createBearerTokenHook({
    options,                                      // read on every request
    origins: () => [client.getBaseURL(), 'https://upload.example.com/'],
    headers: () => ({ 'x-api-key': 'my-key' }),  // optional, API origins only
}));

await client.get('videos');                                  // Bearer <options.token>
await client.get('videos', { bearerToken: 'user-b' });       // Bearer user-b, options untouched
await client.get('videos', { bearerToken: '' });             // no token for this call
await client.get('https://cdn.example.com/a.mp4');           // no token, no x-api-key
```

- The token is a string or a function returning one (awaited on every request). An empty token sends no header; an empty per-request `bearerToken` sends none for that request, even when `options.token` is set.
- The per-request `bearerToken` option wins over `options.token`; neither is sent to another origin, and `options` is never changed, so concurrent requests for different users can share one client. `bearerToken` is per request only: a client default is ignored and `toOptions()` never holds one.
- A retry from an error hook (returning `error.request`) resolves the token again: the header the hook set itself is replaced, so a `401` hook can refresh `options.token` and retry. A request with its own `bearerToken` keeps it on the retry, where it still wins over the refreshed `options.token`: the error hook updates or deletes `error.request.bearerToken` before returning it. A header the error hook sets on the retry is kept, and a retry the error hook points at another origin carries none of the hook's headers.
- Register the hook after any request hook that rewrites the URL: it decides by the URL it is given.
- A request that sets its own `authorization` header (per request or as a client default) keeps it; the extra `headers` are still added, except a header the request sets itself.
- An origin is scheme, host and port: `http://api.example.com` is not `https://api.example.com`. A relative URL without a base URL gets nothing.
- The hook sees only the first request: with the default `redirect: 'follow'`, fetch follows a redirect on its own. Fetch drops `authorization` on a redirect to another origin, but forwards every other header, so an extra header such as `x-api-key` reaches the redirect's target. Set `redirect: 'manual'` (required when an extra header holds a secret) and call through [`BaseAPI.call`](/guide/building-a-client#calls-that-reject-a-redirect), which rejects the `3xx` (without running the `responseError` hooks).
