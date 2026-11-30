/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { HeaderName, MemoryTransport, isHttpResponseError } from 'hapic';
import {
    TiktokClient,
    TiktokErrorCode,
    TiktokScope,
    isTiktokError,
} from '../../../src';

function createTransport(status: number, body: unknown) {
    return new MemoryTransport({
        fetch: () => ({
            status,
            headers: { [HeaderName.CONTENT_TYPE]: 'application/json' },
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

function formOf(transport: MemoryTransport) {
    return new URLSearchParams(transport.requests.at(-1)!.body as string);
}

describe('src/domains/oauth', () => {
    it('builds the consent URL with client_key and comma-joined scopes', () => {
        const client = new TiktokClient({ oauth: { clientKey: 'key', redirectUri: 'https://app/cb' } });
        const url = new URL(client.oauth.buildAuthorizeURL({
            state: 's',
            scope: [TiktokScope.USER_INFO_BASIC, TiktokScope.VIDEO_UPLOAD],
            disable_auto_auth: 1,
        }));

        expect(url.origin + url.pathname).toBe('https://www.tiktok.com/v2/auth/authorize/');
        expect(url.searchParams.get('client_key')).toBe('key');
        expect(url.searchParams.get('client_id')).toBeNull();
        expect(url.searchParams.get('scope')).toBe('user.info.basic,video.upload');
        expect(url.searchParams.get('response_type')).toBe('code');
        expect(url.searchParams.get('redirect_uri')).toBe('https://app/cb');
        expect(url.searchParams.get('state')).toBe('s');
        expect(url.searchParams.get('disable_auto_auth')).toBe('1');
    });

    it('falls back to the configured scope', () => {
        const client = new TiktokClient({ oauth: { clientKey: 'key', scope: 'user.info.basic' } });
        const url = new URL(client.oauth.buildAuthorizeURL());

        expect(url.searchParams.get('scope')).toBe('user.info.basic');
    });

    it('exchanges a code with client_key and client_secret', async () => {
        const transport = createTransport(200, TOKEN);
        const client = new TiktokClient({
            request: { transport },
            oauth: {
                clientKey: 'key',
                clientSecret: 'secret',
                redirectUri: 'https://app/cb',
            },
        });

        const token = await client.oauth.createWithAuthorizationCode({ code: 'c', code_verifier: 'v' });

        expect(token).toEqual(TOKEN);

        const request = transport.requests.at(-1)!;

        expect(request.url).toBe('https://open.tiktokapis.com/v2/oauth/token/');
        expect(request.method).toBe('POST');

        const form = formOf(transport);

        expect(form.get('client_key')).toBe('key');
        expect(form.get('client_secret')).toBe('secret');
        expect(form.get('code')).toBe('c');
        expect(form.get('code_verifier')).toBe('v');
        expect(form.get('grant_type')).toBe('authorization_code');
        expect(form.get('redirect_uri')).toBe('https://app/cb');
        expect(form.has('client_id')).toBe(false);
    });

    it('refreshes without a scope parameter', async () => {
        const transport = createTransport(200, TOKEN);
        const client = new TiktokClient({
            request: { transport },
            oauth: {
                clientKey: 'key',
                clientSecret: 'secret',
                scope: 'user.info.basic',
            },
        });

        await client.oauth.createWithRefreshToken('old');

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
        const client = new TiktokClient({
            request: { transport },
            oauth: { clientKey: 'key', clientSecret: 'secret' },
        });

        await expect(client.oauth.revoke('tok')).resolves.toBeUndefined();

        expect(transport.requests.at(-1)!.url).toBe('https://open.tiktokapis.com/v2/oauth/revoke/');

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
        const client = new TiktokClient({
            request: { transport },
            oauth: { clientKey: 'key', clientSecret: 'secret' },
        });

        const error = await client.oauth.createWithAuthorizationCode({ code: 'c' }).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(200);
        expect(error.response.data.error).toBe('invalid_grant');
        expect(error.request.headers).toBeUndefined();
    });

    it('throws for a 200 revoke answer carrying an error', async () => {
        const transport = createTransport(200, { error: 'invalid_request' });
        const client = new TiktokClient({
            request: { transport },
            oauth: { clientKey: 'key', clientSecret: 'secret' },
        });

        const error = await client.oauth.revoke('tok').catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
    });

    it('throws for a 200 token answer without an access token', async () => {
        const transport = createTransport(200, { open_id: 'x' });
        const client = new TiktokClient({
            request: { transport },
            oauth: { clientKey: 'key', clientSecret: 'secret' },
        });

        const error = await client.oauth.createWithRefreshToken('r').catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(200);
    });

    it('throws an HttpResponseError for a 400 OAuth error body', async () => {
        const transport = createTransport(400, {
            error: 'invalid_grant',
            error_description: 'bad',
            log_id: 'l',
        });
        const client = new TiktokClient({
            request: { transport },
            oauth: { clientKey: 'key', clientSecret: 'secret' },
        });

        const error = await client.oauth.createWithAuthorizationCode({ code: 'c' }).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(400);
        expect(error.response.data.error).toBe('invalid_grant');
    });

    it('throws for a redirect answer instead of following it', async () => {
        const transport = createTransport(302, {});
        const client = new TiktokClient({
            request: { transport },
            oauth: { clientKey: 'key', clientSecret: 'secret' },
        });

        const error = await client.oauth.revoke('tok').catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(302);
    });

    it('keeps the secret out of a thrown error', async () => {
        const transport = createTransport(400, { error: 'invalid_grant' });
        const client = new TiktokClient({
            request: { transport },
            oauth: { clientKey: 'key', clientSecret: 'topsecret' },
        });

        const error = await client.oauth.createWithAuthorizationCode({ code: 'c' }).catch((e) => e);

        expect(error.message).not.toContain('topsecret');
        expect(JSON.stringify(error.request)).not.toContain('topsecret');
    });

    it('keeps the secret out of a thrown 200 OAuth error', async () => {
        const transport = createTransport(200, { error: 'invalid_grant', log_id: 'l' });
        const client = new TiktokClient({
            request: { transport },
            oauth: { clientKey: 'key', clientSecret: 'topsecret' },
        });

        const error = await client.oauth.createWithAuthorizationCode({ code: 'c' }).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(200);
        expect(error.message).not.toContain('topsecret');
        expect(JSON.stringify(error)).not.toContain('topsecret');
    });

    it('names the token endpoint in a 200 OAuth error without a response URL', async () => {
        const transport = createTransport(200, { error: 'invalid_grant' });
        const client = new TiktokClient({
            request: { transport },
            oauth: { clientKey: 'key', clientSecret: 'secret' },
        });

        const error = await client.oauth.createWithAuthorizationCode({ code: 'c' }).catch((e) => e);

        expect(error.request.url).toBe('https://open.tiktokapis.com/v2/oauth/token/');
        expect(error.message).toContain('(POST https://open.tiktokapis.com/v2/oauth/token/)');
        expect(error.message).not.toContain('[object Object]');
    });

    it('names the revocation endpoint in a 200 revoke error without a response URL', async () => {
        const transport = createTransport(200, { error: 'invalid_request' });
        const client = new TiktokClient({
            request: { transport },
            oauth: { clientKey: 'key', clientSecret: 'secret' },
        });

        const error = await client.oauth.revoke('tok').catch((e) => e);

        expect(error.request.url).toBe('https://open.tiktokapis.com/v2/oauth/revoke/');
        expect(error.message).toContain('(POST https://open.tiktokapis.com/v2/oauth/revoke/)');
    });

    it('throws client_key_missing before a request', async () => {
        const transport = createTransport(200, TOKEN);
        const client = new TiktokClient({ request: { transport }, oauth: { clientSecret: 'secret' } });

        let thrown: unknown;

        try {
            client.oauth.buildAuthorizeURL();
        } catch (e) {
            thrown = e;
        }

        expect(isTiktokError(thrown)).toBe(true);

        const errors = await Promise.all([
            client.oauth.createWithAuthorizationCode({ code: 'c' }).catch((e) => e),
            client.oauth.createWithRefreshToken('r').catch((e) => e),
            client.oauth.revoke('t').catch((e) => e),
        ]);

        for (const error of errors) {
            expect(isTiktokError(error)).toBe(true);
            expect(error.code).toBe(TiktokErrorCode.CLIENT_KEY_MISSING);
        }

        expect(transport.requests).toHaveLength(0);
    });
});
