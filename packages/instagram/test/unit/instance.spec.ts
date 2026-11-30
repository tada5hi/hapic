/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { HeaderName, MemoryTransport, isHttpResponseError } from 'hapic';
import type { InstagramTokenAnswer } from '../../src';
import {
    INSTAGRAM_AUTHORIZATION_ENDPOINT,
    INSTAGRAM_GRAPH_URL,
    INSTAGRAM_TOKEN_ENDPOINT,
    InstagramClient,
    InstagramScope,
    createClient,
    isClient,
} from '../../src';

function createTransport(body: unknown, status = 200) {
    return new MemoryTransport({
        fetch: () => ({
            status,
            headers: { [HeaderName.CONTENT_TYPE]: 'application/json' },
            body: body as any,
        }),
    });
}

const oauth2 = {
    clientId: 'id',
    clientSecret: 'secret',
    redirectUri: 'https://app/cb',
};

describe('src/instance', () => {
    it('should guard its own instances', () => {
        expect(isClient(createClient())).toBe(true);
        expect(isClient({})).toBe(false);
    });

    it('should default the base URL without mutating the provided config', () => {
        const input = {};

        expect(new InstagramClient(input).getBaseURL()).toBe(INSTAGRAM_GRAPH_URL);
        expect(input).toEqual({});
    });

    it('should build the consent URL with comma-joined scopes', () => {
        const client = new InstagramClient({ oauth2 });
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

    it('should exchange a code and unwrap the data array', async () => {
        const transport = createTransport({
            data: [{
                access_token: 'short',
                user_id: '17841',
                permissions: 'instagram_business_basic',
            }],
        });
        const client = new InstagramClient({ request: { transport }, oauth2 });

        const token = await client.oauth2.token.createWithAuthorizationCode<
            Record<never, never>,
            InstagramTokenAnswer
        >({ code: 'c' });

        expect(token.access_token).toBe('short');
        expect(token.user_id).toBe('17841');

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
        const client = new InstagramClient({ request: { transport }, oauth2 });

        const token = await client.oauth2.token.createWithAuthorizationCode<
            Record<never, never>,
            InstagramTokenAnswer
        >({ code: 'c' });

        expect(token.access_token).toBe('short');
        expect(token.user_id).toBe(17841);
    });
    it('should keep the client secret out of a failed code exchange', async () => {
        const transport = createTransport({ error_message: 'bad code' }, 400);
        const client = new InstagramClient({
            request: { transport },
            oauth2: { ...oauth2, clientSecret: 'the-secret' },
        });

        const error = await client.oauth2.token.createWithAuthorizationCode({ code: 'c' }).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(400);
        expect(error.message).not.toContain('the-secret');
        expect(JSON.stringify(error)).not.toContain('the-secret');
    });
});
