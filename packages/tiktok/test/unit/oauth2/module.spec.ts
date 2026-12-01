/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { OAuth2Client, isClient as isOAuth2Client } from '@hapic/oauth2';
import { HeaderName, MemoryTransport, isHttpResponseError } from 'hapic';
import {
    TIKTOK_AUTHORIZATION_ENDPOINT,
    TIKTOK_REVOCATION_ENDPOINT,
    TIKTOK_TOKEN_ENDPOINT,
    TiktokClient,
    TiktokErrorCode,
    TiktokOAuth2Client,
    TiktokScope,
    isTiktokError,
    isTiktokOAuth2Client,
} from '../../../src';

function createTransport(status: number, body: unknown, headers: Record<string, string> = {}) {
    return new MemoryTransport({
        fetch: () => ({
            status,
            headers: { [HeaderName.CONTENT_TYPE]: 'application/json', ...headers },
            body: body as any,
        }),
    });
}

const TOKEN = {
    access_token: 'at',
    expires_in: 86400,
    refresh_token: 'rt',
    refresh_expires_in: 31536000,
    open_id: 'oid',
    scope: 'user.info.basic,video.upload',
    token_type: 'Bearer',
};

const oauth2 = { clientId: 'key', clientSecret: 'secret' };

function formOf(transport: MemoryTransport) {
    return new URLSearchParams(transport.requests.at(-1)!.body as string);
}

describe('src/oauth2', () => {
    it('is an OAuth2Client with the TikTok endpoints and no redirect', () => {
        const client = new TiktokOAuth2Client({ options: oauth2 });

        expect(isOAuth2Client(client)).toBe(true);
        expect(isTiktokOAuth2Client(client)).toBe(true);
        expect(isTiktokOAuth2Client(new OAuth2Client())).toBe(false);
        expect(client.options.authorizationEndpoint).toBe(TIKTOK_AUTHORIZATION_ENDPOINT);
        expect(client.options.tokenEndpoint).toBe(TIKTOK_TOKEN_ENDPOINT);
        expect(client.options.revocationEndpoint).toBe(TIKTOK_REVOCATION_ENDPOINT);
        expect(client.defaults.redirect).toBe('manual');
    });

    it('builds the consent URL with client_key and comma-joined scopes', () => {
        const client = new TiktokClient({ options: { oauth2: { clientId: 'key', redirectUri: 'https://app/cb' } } });
        const url = new URL(client.oauth2.authorize.buildURL({
            state: 's',
            scope: [TiktokScope.USER_INFO_BASIC, TiktokScope.VIDEO_UPLOAD],
            disable_auto_auth: 1,
        }));

        expect(url.origin + url.pathname).toBe(TIKTOK_AUTHORIZATION_ENDPOINT);
        expect(url.searchParams.get('client_key')).toBe('key');
        expect(url.searchParams.get('client_id')).toBeNull();
        expect(url.searchParams.get('scope')).toBe('user.info.basic,video.upload');
        expect(url.searchParams.get('response_type')).toBe('code');
        expect(url.searchParams.get('redirect_uri')).toBe('https://app/cb');
        expect(url.searchParams.get('state')).toBe('s');
        expect(url.searchParams.get('disable_auto_auth')).toBe('1');
    });

    it('falls back to the configured scope for an empty per-call scope', () => {
        const client = new TiktokClient({ options: { oauth2: { clientId: 'key', scope: ['user.info.basic'] } } });

        for (const scope of [[], '']) {
            const url = new URL(client.oauth2.authorize.buildURL({ scope: scope as string[] }));

            expect(url.searchParams.get('scope')).toBe('user.info.basic');
        }
    });

    it('falls back to the configured scope and adds S256 to a code challenge', () => {
        const client = new TiktokClient({ options: { oauth2: { clientId: 'key', scope: ['user.info.basic', 'video.publish'] } } });
        const url = new URL(client.oauth2.authorize.buildURL({ code_challenge: 'cc' }));

        expect(url.searchParams.get('scope')).toBe('user.info.basic,video.publish');
        expect(url.searchParams.get('code_challenge')).toBe('cc');
        expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    });

    it('exchanges a code with client_key and client_secret and types the answer', async () => {
        const transport = createTransport(200, TOKEN);
        const client = new TiktokClient({
            request: { transport },
            options: {
                token: 'api-token',
                oauth2: { ...oauth2, redirectUri: 'https://app/cb' },
            },
        });

        const token = await client.oauth2.token.createWithAuthorizationCode({ code: 'c', code_verifier: 'v' });
        const openId: string = token.open_id;
        const refreshExpiresIn: number = token.refresh_expires_in;

        expect(token).toEqual(TOKEN);
        expect(openId).toBe('oid');
        expect(refreshExpiresIn).toBe(31536000);

        const request = transport.requests.at(-1)!;

        expect(request.url).toBe(TIKTOK_TOKEN_ENDPOINT);
        expect(request.method).toBe('POST');
        expect((request.headers as Headers).get('Authorization')).toBeNull();

        const form = formOf(transport);

        expect(form.get('client_key')).toBe('key');
        expect(form.get('client_secret')).toBe('secret');
        expect(form.get('code')).toBe('c');
        expect(form.get('code_verifier')).toBe('v');
        expect(form.get('grant_type')).toBe('authorization_code');
        expect(form.get('redirect_uri')).toBe('https://app/cb');
        expect(form.has('client_id')).toBe(false);
    });

    it('sends a client_id passed to a grant as client_key', async () => {
        const transport = createTransport(200, TOKEN);
        const client = new TiktokClient({ request: { transport }, options: { oauth2 } });

        await client.oauth2.token.createWithAuthorizationCode({ code: 'c', client_id: 'other' });

        const form = formOf(transport);

        expect(form.get('client_key')).toBe('other');
        expect(form.has('client_id')).toBe(false);
    });

    it('refreshes without a scope parameter', async () => {
        const transport = createTransport(200, TOKEN);
        const client = new TiktokClient({
            request: { transport },
            options: { oauth2: { ...oauth2, scope: 'user.info.basic' } },
        });

        const token = await client.oauth2.token.createWithRefreshToken({ refresh_token: 'old' });

        expect(token.open_id).toBe('oid');

        const form = formOf(transport);

        expect(form.get('grant_type')).toBe('refresh_token');
        expect(form.get('refresh_token')).toBe('old');
        expect(form.get('client_key')).toBe('key');
        expect(form.get('client_secret')).toBe('secret');
        expect(form.has('scope')).toBe(false);
        expect(form.has('client_id')).toBe(false);
    });

    it('revokes with client_key, client_secret and token', async () => {
        const transport = createTransport(200, {});
        const client = new TiktokClient({ request: { transport }, options: { oauth2 } });

        await client.oauth2.token.revoke({ token: 'tok' });

        expect(transport.requests.at(-1)!.url).toBe(TIKTOK_REVOCATION_ENDPOINT);

        const form = formOf(transport);

        expect(form.get('client_key')).toBe('key');
        expect(form.get('client_secret')).toBe('secret');
        expect(form.get('token')).toBe('tok');
        expect(form.has('client_id')).toBe(false);
    });

    it('throws an HttpResponseError for a 200 OAuth error body', async () => {
        const transport = createTransport(200, {
            error: 'invalid_grant',
            error_description: 'bad',
            log_id: 'l',
        });
        const client = new TiktokClient({ request: { transport }, options: { oauth2 } });

        const error = await client.oauth2.token.createWithAuthorizationCode({ code: 'c' }).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(200);
        expect(error.response.data.error).toBe('invalid_grant');
        expect(error.request.headers).toBeUndefined();
    });

    it('throws for a 200 revoke answer carrying an error', async () => {
        const transport = createTransport(200, { error: 'invalid_request' });
        const client = new TiktokClient({ request: { transport }, options: { oauth2 } });

        const error = await client.oauth2.token.revoke({ token: 'tok' }).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
    });

    it('throws for a 200 token answer without an access token', async () => {
        const transport = createTransport(200, { open_id: 'x' });
        const client = new TiktokClient({ request: { transport }, options: { oauth2 } });

        const error = await client.oauth2.token.createWithRefreshToken({ refresh_token: 'r' }).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(200);
    });

    it('throws an HttpResponseError for a 400 OAuth error body', async () => {
        const transport = createTransport(400, {
            error: 'invalid_grant',
            error_description: 'bad',
            log_id: 'l',
        });
        const client = new TiktokClient({ request: { transport }, options: { oauth2 } });

        const error = await client.oauth2.token.createWithAuthorizationCode({ code: 'c' }).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(400);
        expect(error.response.data.error).toBe('invalid_grant');
    });

    it.each([
        ['token', (client: TiktokClient) => client.oauth2.token.createWithRefreshToken({ refresh_token: 'r' })],
        ['revocation', (client: TiktokClient) => client.oauth2.token.revoke({ token: 'tok' })],
    ])('throws for a 302 of the %s endpoint instead of following it', async (_name, run) => {
        const transport = createTransport(302, {}, { Location: 'https://elsewhere.test/x' });
        const client = new TiktokClient({
            request: { transport },
            options: { oauth2: { clientId: 'key', clientSecret: 'topsecret' } },
        });

        const error = await run(client).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(302);
        expect(JSON.stringify(error)).not.toContain('topsecret');
        expect(transport.requests).toHaveLength(1);
    });

    it('keeps the secret out of a thrown error', async () => {
        const transport = createTransport(400, { error: 'invalid_grant' });
        const client = new TiktokClient({
            request: { transport },
            options: { oauth2: { clientId: 'key', clientSecret: 'topsecret' } },
        });

        const error = await client.oauth2.token.createWithAuthorizationCode({ code: 'c' }).catch((e) => e);

        expect(error.message).not.toContain('topsecret');
        expect(JSON.stringify(error.request)).not.toContain('topsecret');
    });

    it('keeps the secret out of a thrown 200 OAuth error', async () => {
        const transport = createTransport(200, { error: 'invalid_grant', log_id: 'l' });
        const client = new TiktokClient({
            request: { transport },
            options: { oauth2: { clientId: 'key', clientSecret: 'topsecret' } },
        });

        const error = await client.oauth2.token.createWithAuthorizationCode({ code: 'c' }).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(200);
        expect(error.message).not.toContain('topsecret');
        expect(JSON.stringify(error)).not.toContain('topsecret');
    });

    it('names the token endpoint in a 200 OAuth error without a response URL', async () => {
        const transport = createTransport(200, { error: 'invalid_grant' });
        const client = new TiktokClient({ request: { transport }, options: { oauth2 } });

        const error = await client.oauth2.token.createWithAuthorizationCode({ code: 'c' }).catch((e) => e);

        expect(error.request.url).toBe(TIKTOK_TOKEN_ENDPOINT);
        expect(error.message).toContain(`(POST ${TIKTOK_TOKEN_ENDPOINT})`);
        expect(error.message).not.toContain('[object Object]');
    });

    it('names the revocation endpoint in a 200 revoke error without a response URL', async () => {
        const transport = createTransport(200, { error: 'invalid_request' });
        const client = new TiktokClient({ request: { transport }, options: { oauth2 } });

        const error = await client.oauth2.token.revoke({ token: 'tok' }).catch((e) => e);

        expect(error.request.url).toBe(TIKTOK_REVOCATION_ENDPOINT);
        expect(error.message).toContain(`(POST ${TIKTOK_REVOCATION_ENDPOINT})`);
    });

    it('throws client_key_missing before a request', async () => {
        const transport = createTransport(200, TOKEN);
        const client = new TiktokClient({ request: { transport }, options: { oauth2: { clientSecret: 'secret' } } });

        let thrown: unknown;

        try {
            client.oauth2.authorize.buildURL();
        } catch (e) {
            thrown = e;
        }

        expect(isTiktokError(thrown)).toBe(true);

        const errors = await Promise.all([
            client.oauth2.token.createWithAuthorizationCode({ code: 'c' }).catch((e) => e),
            client.oauth2.token.createWithRefreshToken({ refresh_token: 'r' }).catch((e) => e),
            client.oauth2.token.revoke({ token: 't' }).catch((e) => e),
        ]);

        for (const error of errors) {
            expect(isTiktokError(error)).toBe(true);
            expect(error.code).toBe(TiktokErrorCode.CLIENT_KEY_MISSING);
        }

        expect(transport.requests).toHaveLength(0);
    });

    it('uses a passed TiktokOAuth2Client as it is', () => {
        const instance = new TiktokOAuth2Client({ options: { clientId: 'own' } });
        const client = new TiktokClient({ options: { oauth2: instance } });

        expect(client.oauth2).toBe(instance);
    });

    it('refuses a passed OAuth2Client that is no TiktokOAuth2Client', () => {
        let thrown: unknown;

        try {
            // eslint-disable-next-line no-new
            new TiktokClient({ options: { oauth2: new OAuth2Client() as TiktokOAuth2Client } });
        } catch (e) {
            thrown = e;
        }

        expect(isTiktokError(thrown)).toBe(true);
        expect((thrown as { code: string }).code).toBe(TiktokErrorCode.OAUTH2_CLIENT_INVALID);
    });

    it('keeps the request defaults but not the base URL and headers on the inner client', () => {
        const client = new TiktokClient({ request: { headers: { 'x-a': '1' } } });

        expect(client.oauth2.defaults.redirect).toBe('manual');
        expect(client.oauth2.getHeader('x-a')).toBeNull();
        expect(client.oauth2.getBaseURL()).toBeUndefined();
    });

    it('keeps no redirect for an explicit undefined redirect', () => {
        const client = new TiktokClient({ request: { redirect: undefined, errorTransform: undefined } });
        const inner = new TiktokOAuth2Client({ request: { redirect: undefined } });

        expect(client.defaults.redirect).toBe('manual');
        expect(client.defaults.errorTransform).toBeDefined();
        expect(client.oauth2.defaults.redirect).toBe('manual');
        expect(inner.defaults.redirect).toBe('manual');
    });
});
