---
package:
  name: "@hapic/oauth2"
  summary: "OAuth2 and OpenID Connect client: authorization URLs, every token grant, device authorization, introspection and userinfo."
  accent: "#818cf8"
  order: 2
---

# @hapic/oauth2

An OAuth2 / OpenID Connect client — build authorization URLs, exchange every grant type for tokens, run the device authorization flow, introspect and revoke them, and fetch userinfo. It extends the base [`Client`](/guide/client) and registers its own cross-realm marker, `Symbol.for('@hapic/oauth2/OAuth2Client')`, alongside the inherited `Client` marker.

## Installation

```bash
npm install hapic @hapic/oauth2 --save
```

## Creating a client

`OAuth2Client` takes a `request` block (base client options) and an `options` block describing the provider's endpoints and your credentials.

```typescript
import { OAuth2Client } from '@hapic/oauth2';

const client = new OAuth2Client({
    request: {
        baseURL: 'https://auth.example.com/',
    },
    options: {
        clientId: 'my-app',
        clientSecret: 'super-secret',
        redirectUri: 'https://app.example.com/callback',
        tokenEndpoint: '/oauth2/token',
        // must be an absolute URL: it is built into a link, not requested
        authorizationEndpoint: 'https://auth.example.com/oauth2/authorize',
        userinfoEndpoint: '/oauth2/userinfo',
        scope: ['openid', 'profile', 'email'],
    },
});
```

The package exports the usual registry (`createClient`, `useClient`, `setClient`, …) — see [Instance Registry](/guide/instance).

## Domain APIs

| Property | Class | Key methods |
|----------|-------|-------------|
| `client.authorize` | `AuthorizeAPI` | `buildURL(params?)` |
| `client.token` | `TokenAPI` | `createWithClientCredentials` · `createWithPassword` · `createWithAuthorizationCode` · `createWithRefreshToken` · `createWithDeviceCode` · `pollWithDeviceCode` · `createWithTokenExchange` · `create` · `introspect` · `revoke` |
| `client.userInfo` | `UserInfoAPI` | `get(header?, options?)` |
| `client.deviceAuthorization` | `DeviceAuthorizationAPI` | `create(params?, options?)` |

## Token grants

Each grant has a dedicated, typed method that returns a `TokenGrantResponse` (`access_token`, `token_type`, `expires_in`, and optionally `refresh_token` / `id_token`).

### Client credentials (service-to-service)

```typescript
const token = await client.token.createWithClientCredentials({
    scope: 'api:read',
});
// { access_token, token_type: 'Bearer', expires_in, … }
```

### Resource owner password

```typescript
const token = await client.token.createWithPassword({
    username: 'admin',
    password: 'start123',
});
```

### Authorization code

```typescript
// 1. send the user to the authorization endpoint
const url = client.authorize.buildURL({
    state: 'csrf-token',
    scope: ['openid', 'profile'],
});
// redirect the browser to `url`

// 2. exchange the returned code in your callback handler
const token = await client.token.createWithAuthorizationCode({
    code: codeFromCallback,
});
```

`buildURL` fills `client_id`, `redirect_uri` and `scope` from the client options when omitted and defaults `response_type` to `code`. Besides the OAuth2 parameters (`response_mode`, `state`, `code_challenge`, `code_challenge_method`), it accepts the typed OpenID Connect authentication request parameters `nonce`, `display`, `prompt`, `max_age`, `ui_locales`, `id_token_hint`, `login_hint` and `acr_values`. Any other key (e.g. `audience`, `resource`) is passed through to the URL as well:

```typescript
const url = client.authorize.buildURL({
    scope: ['openid', 'profile'],
    nonce: 'n-0S6_WzA2Mj',
    prompt: ['login', 'consent'], // → prompt=login+consent
    max_age: 0,
    acr_values: 'urn:mace:incommon:iap:silver',
    audience: 'https://api.example.com', // custom parameter
});
```

Array values of the typed parameters are space-joined, an array of any other parameter repeats it once per item (e.g. `resource`, RFC 8707), numbers are stringified, and empty (`''`, `null`, `undefined`) values are skipped. Values of other types are ignored. The same logic is available standalone as `buildAuthorizeURL(endpoint, parameters)`.

Any other key of the parameters object is written to the URL as a custom parameter and replaces a parameter of the same name the endpoint already carries. The credentials of the token request (`client_secret`, `client_assertion`, `code_verifier`, `password`, `refresh_token`) are the exception: the authorize URL is opened in the browser, so they are never written to it. Keep them out of the object anyway, and pass a dedicated parameters object, not one shared with the token request.

::: warning Type change
`AuthorizeParameters` has an index signature for custom parameters. An object typed as an `interface`, or one with a non-string extra property, is no longer assignable; use a `type` alias or build the object inline.
:::

### Refresh

```typescript
const refreshed = await client.token.createWithRefreshToken({
    refresh_token: token.refresh_token!,
});
```

Providers that deviate from RFC 6749 are served by extension parameters and extra answer fields. `createWithAuthorizationCode`, `createWithRefreshToken` and `revoke` send keys beyond the RFC as given (their type is inferred from the object), for example TikTok's `client_key` in place of `client_id`. The token answer keeps every field the server sends next to the known ones, so `open_id`, `user_id` or `refresh_expires_in` reach you as `token.open_id`; `token_type` defaults to `Bearer`. The known optional fields are kept only with their type and dropped otherwise: `refresh_token` as a non-empty string, `refresh_token_expires_in` as a number, `id_token`, `mac_key`, `mac_algorithm`, `issued_token_type` and `scope` as strings. The grant methods resolve with `TokenGrantResponse`, which has no index signature, so such fields are untyped there: read them through a cast, or type them in a subclass of `TokenAPI` that overrides the grant method with a narrower return type.

```typescript
const token = await client.token.createWithAuthorizationCode<{ client_key: string }>({
    code,
    client_key: 'key',
});

const { open_id } = token as typeof token & { open_id?: string };
```

### Token exchange

RFC 8693 trades a token for another one, e.g. a user's access token for a token of another audience. `TokenTypeIdentifier` holds the token type URIs (`ACCESS_TOKEN`, `REFRESH_TOKEN`, `ID_TOKEN`, `SAML1`, `SAML2`, `JWT`).

```typescript
import { TokenTypeIdentifier } from '@hapic/oauth2';

const token = await client.token.createWithTokenExchange({
    subject_token: userToken,
    subject_token_type: TokenTypeIdentifier.ACCESS_TOKEN,
    audience: ['api-a', 'api-b'], // → audience=api-a&audience=api-b
    // parameters of the authorization server beyond RFC 8693
    cap: ['project:read', 'node:read'], // → cap=project:read node:read
    expires_in: 60,
});
```

`actor_token` requires `actor_token_type`; `requested_token_type`, `resource` and `scope` are optional. An `audience` or `resource` array repeats the parameter, any other array is joined with spaces. Keys beyond RFC 8693 are sent as extension parameters with a string, number, boolean or string array value; their type is inferred from the object, or pinned with `createWithTokenExchange<{ cap: string[] }>(…)`. The `scope` of the client options is not applied. The response carries `issued_token_type` when the server sends it.

### Device authorization

For devices without a browser or keyboard (RFC 8628): request a user code, show it, then poll the token endpoint until the user has approved.

```typescript
const authorization = await client.deviceAuthorization.create({ scope: 'openid' });

console.log(`Open ${authorization.verification_uri} and enter ${authorization.user_code}`);

const token = await client.token.pollWithDeviceCode(authorization, {
    signal: AbortSignal.timeout(authorization.expires_in * 1000),
});
```

`deviceAuthorization.create` posts to `deviceAuthorizationEndpoint` (default `/device_authorization`, also read from the discovery document). `pollWithDeviceCode` waits `interval` seconds (default 5) before each request, keeps polling on `authorization_pending`, adds 5 seconds on `slow_down`, and rejects with any other error. With `expires_in` it stops once the next wait would end after the deadline and rejects with the last pending error, so a rejection with `authorization_pending` or `slow_down` always means the deadline passed; aborting the `signal` rejects with its reason. Every parameter is sent except `interval`, `expires_in` and the fields only shown to the user (`user_code`, `verification_uri`, `verification_uri_complete`), so extension parameters of the authorization server travel along:

```typescript
const token = await client.token.pollWithDeviceCode({
    ...authorization,
    realm_name: 'master', // e.g. Authup
});
```

## Introspection & revocation

```typescript
const claims = await client.token.introspect({ token: token.access_token });
await client.token.revoke({ token: token.access_token });
```

With `redirect: 'manual'` on the request options, a `3xx` from any endpoint (token, revocation, introspection, userinfo, device authorization) rejects with an `HttpResponseError` (passed through `errorTransform`, else `stripClientError`) and is not followed; the default `redirect: 'follow'` keeps fetch's behaviour.

## Userinfo

`userInfo.get()` accepts a bearer token string, a full header string, or an [`AuthorizationHeader`](/guide/headers#the-authorizationheader-type) descriptor:

```typescript
const profile = await client.userInfo.get(token.access_token);
// { sub, name, email, … }
```

A second argument (`UserInfoOptions`) takes a `signal` to abort the request and a `timeout` in milliseconds; without a `timeout` the client's timeout applies:

```typescript
const controller = new AbortController();

await client.userInfo.get(token.access_token, {
    signal: controller.signal,
    timeout: 5_000,
});
```

## OpenID Connect discovery

Skip hand-wiring endpoints: fetch the provider's `.well-known/openid-configuration` and build a client from it.

```typescript
import {
    buildOpenIDDiscoveryURL,
    createClientWithOpenIDDiscoveryURL,
} from '@hapic/oauth2';

const discoveryUrl = buildOpenIDDiscoveryURL('https://auth.example.com');
// → https://auth.example.com/.well-known/openid-configuration

const client = await createClientWithOpenIDDiscoveryURL(discoveryUrl);
// authorization / token / userinfo / introspection / revocation / device authorization endpoints
// are populated from the provider metadata

const token = await client.token.createWithClientCredentials();
```

The second argument is either client options or an existing client used for the discovery request:

- **Client options** (`baseURL`, `headers`, `transport`, …) configure both the discovery request and the returned client.
- **A client**: the returned client is built from its current configuration (`client.toOptions()`): defaults, headers and transport, where the transport is the same instance. Its hooks are **not** carried over (hooks are bound to a client instance), so register those on the returned client.
