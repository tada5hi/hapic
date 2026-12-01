/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { OAuth2Client, isClient as isOAuth2Client } from '@hapic/oauth2';
import { HeaderName, MemoryTransport, isHttpResponseError } from 'hapic';
import {
    INSTAGRAM_AUTHORIZATION_ENDPOINT,
    INSTAGRAM_TOKEN_ENDPOINT,
    InstagramClient,
    InstagramErrorCode,
    InstagramOAuth2Client,
    InstagramScope,
    isInstagramError,
    isInstagramOAuth2Client,
} from '../../../src';
import type { InstagramError } from '../../../src';

function createTransport(body: unknown, status = 200, headers: Record<string, string> = {}) {
    return new MemoryTransport({
        fetch: () => ({
            status,
            headers: { [HeaderName.CONTENT_TYPE]: 'application/json', ...headers },
            body: body as any,
        }),
    });
}

const oauth2 = {
    clientId: 'id',
    clientSecret: 'secret',
    redirectUri: 'https://app/cb',
};

describe('src/oauth2', () => {
    it('should be an OAuth2Client with the Instagram endpoints and no redirect', () => {
        const client = new InstagramOAuth2Client({ options: oauth2 });

        expect(isOAuth2Client(client)).toBe(true);
        expect(isInstagramOAuth2Client(client)).toBe(true);
        expect(isInstagramOAuth2Client(new OAuth2Client())).toBe(false);
        expect(client.options.authorizationEndpoint).toBe(INSTAGRAM_AUTHORIZATION_ENDPOINT);
        expect(client.options.tokenEndpoint).toBe(INSTAGRAM_TOKEN_ENDPOINT);
        expect(client.defaults.redirect).toBe('manual');
    });

    it('should build the consent URL with comma-joined scopes', () => {
        const client = new InstagramClient({ options: { oauth2 } });
        const url = new URL(client.oauth2.authorize.buildURL({
            state: 's',
            scope: [
                InstagramScope.BUSINESS_BASIC,
                InstagramScope.BUSINESS_CONTENT_PUBLISH,
            ].join(','),
        }));

        expect(url.origin + url.pathname).toBe(INSTAGRAM_AUTHORIZATION_ENDPOINT);
        expect(url.searchParams.get('scope')).toBe('instagram_business_basic,instagram_business_content_publish');
        expect(url.searchParams.get('client_id')).toBe('id');
    });

    it('should exchange a code, unwrap the data array and type user_id', async () => {
        const transport = createTransport({
            data: [{
                access_token: 'short',
                user_id: '17841',
                permissions: 'instagram_business_basic',
            }],
        });
        const client = new InstagramClient({ request: { transport }, options: { oauth2 } });

        const token = await client.oauth2.token.createWithAuthorizationCode({ code: 'c' });
        const userId: string | number = token.user_id;

        expect(token.access_token).toBe('short');
        expect(userId).toBe('17841');
        expect(token.permissions).toBe('instagram_business_basic');

        const request = transport.requests.at(-1)!;
        const form = new URLSearchParams(String(request.body));

        expect(request.method).toBe('POST');
        expect(request.url).toBe(INSTAGRAM_TOKEN_ENDPOINT);
        expect(form.get('client_id')).toBe('id');
        expect(form.get('client_secret')).toBe('secret');
        expect(form.get('grant_type')).toBe('authorization_code');
        expect(form.get('redirect_uri')).toBe('https://app/cb');
        expect(form.get('code')).toBe('c');
    });

    it('should exchange an unwrapped answer too', async () => {
        const transport = createTransport({ access_token: 'short', user_id: 17841 });
        const client = new InstagramClient({ request: { transport }, options: { oauth2 } });

        const token = await client.oauth2.token.createWithAuthorizationCode({ code: 'c' });

        expect(token.access_token).toBe('short');
        expect(token.user_id).toBe(17841);
    });

    it('should send no API token to the token endpoint', async () => {
        const transport = createTransport({ data: [{ access_token: 'short', user_id: '1' }] });
        const client = new InstagramClient({ request: { transport }, options: { token: 'api-token', oauth2 } });

        await client.oauth2.token.createWithAuthorizationCode({ code: 'c' });

        expect((transport.requests.at(-1)!.headers as Headers).get('Authorization')).toBeNull();
    });

    it('should keep the client secret out of a failed code exchange', async () => {
        const transport = createTransport({ error_message: 'bad code' }, 400);
        const client = new InstagramClient({
            request: { transport },
            options: { oauth2: { ...oauth2, clientSecret: 'the-secret' } },
        });

        const error = await client.oauth2.token.createWithAuthorizationCode({ code: 'c' }).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(400);
        expect(error.message).not.toContain('the-secret');
        expect(JSON.stringify(error)).not.toContain('the-secret');
    });

    it('should reject a 302 of the token endpoint', async () => {
        const transport = createTransport({}, 302, { Location: 'https://elsewhere.test/x' });
        const client = new InstagramClient({
            request: { transport },
            options: { oauth2: { ...oauth2, clientSecret: 'the-secret' } },
        });

        const error = await client.oauth2.token.createWithAuthorizationCode({ code: 'c' }).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(302);
        expect(error.request.url).toBe(INSTAGRAM_TOKEN_ENDPOINT);
        expect(JSON.stringify(error)).not.toContain('the-secret');
        expect(transport.requests).toHaveLength(1);
    });

    it('should use a passed InstagramOAuth2Client as it is', () => {
        const instance = new InstagramOAuth2Client({ options: { clientId: 'own' } });
        const client = new InstagramClient({ options: { oauth2: instance } });

        expect(client.oauth2).toBe(instance);
    });

    it('should refuse a passed OAuth2Client that is no InstagramOAuth2Client', () => {
        let thrown: unknown;

        try {
            // eslint-disable-next-line no-new
            new InstagramClient({ options: { oauth2: new OAuth2Client() as InstagramOAuth2Client } });
        } catch (e) {
            thrown = e;
        }

        expect(isInstagramError(thrown)).toBe(true);
        expect((thrown as InstagramError).code).toBe(InstagramErrorCode.OAUTH2_CLIENT_INVALID);
    });

    it('should keep the request defaults but not the base URL and headers on the inner client', () => {
        const client = new InstagramClient({ request: { headers: { 'x-a': '1' } } });

        expect(client.oauth2.defaults.redirect).toBe('manual');
        expect(client.oauth2.getHeader('x-a')).toBeNull();
        expect(client.oauth2.getBaseURL()).toBeUndefined();
    });

    it('should keep no redirect for an explicit undefined redirect', () => {
        const client = new InstagramClient({ request: { redirect: undefined, errorTransform: undefined } });
        const inner = new InstagramOAuth2Client({ request: { redirect: undefined } });

        expect(client.defaults.redirect).toBe('manual');
        expect(client.defaults.errorTransform).toBeDefined();
        expect(client.oauth2.defaults.redirect).toBe('manual');
        expect(inner.defaults.redirect).toBe('manual');
    });

    it.each([
        { data: [] },
        { data: [{ user_id: '1' }] },
        { access_token: '' },
        {},
    ])('should reject a 2xx code exchange without an access token: %j', async (body) => {
        const transport = createTransport(body);
        const client = new InstagramClient({
            request: { transport },
            options: { oauth2: { ...oauth2, clientSecret: 'the-secret' } },
        });

        const error = await client.oauth2.token.createWithAuthorizationCode({ code: 'c' }).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(200);
        expect(JSON.stringify(error)).not.toContain('the-secret');
    });
});
