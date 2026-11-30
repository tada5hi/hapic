/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { HeaderName, MemoryTransport, isHttpResponseError } from 'hapic';
import { INSTAGRAM_GRAPH_URL, InstagramClient } from '../../../src';

function setup(status = 200) {
    const transport = new MemoryTransport({
        fetch: () => ({
            status,
            headers: { [HeaderName.CONTENT_TYPE]: 'application/json' },
            body: status === 200 ?
                {
                    access_token: 'long',
                    token_type: 'bearer',
                    expires_in: 5184000,
                } :
                { error: { message: 'bad' } },
        }),
    });

    return {
        transport,
        client: new InstagramClient({
            request: { transport },
            options: { token: 'api-token' },
            oauth2: { clientId: 'id', clientSecret: 'secret' },
        }),
    };
}

function authorizationOf(transport: MemoryTransport) {
    const headers = transport.requests.at(-1)!.headers as Headers | undefined;

    return headers?.get('Authorization') ?? null;
}

describe('src/domains/long-lived-token', () => {
    it('should exchange a short-lived token for a long-lived one', async () => {
        const { transport, client } = setup();

        const token = await client.longLivedToken.exchange({
            access_token: 'short',
            client_secret: 'secret',
        });
        const request = transport.requests.at(-1)!;
        const url = new URL(request.url);

        expect(token).toEqual({
            access_token: 'long',
            token_type: 'bearer',
            expires_in: 5184000,
        });
        expect(request.method).toBe('GET');
        expect(url.origin + url.pathname).toBe(`${INSTAGRAM_GRAPH_URL}access_token`);
        expect(url.searchParams.get('grant_type')).toBe('ig_exchange_token');
        expect(url.searchParams.get('client_secret')).toBe('secret');
        expect(url.searchParams.get('access_token')).toBe('short');
        expect(authorizationOf(transport)).toBeNull();
    });

    it('should refresh a long-lived token', async () => {
        const { transport, client } = setup();

        const token = await client.longLivedToken.refresh({ access_token: 'long' });
        const request = transport.requests.at(-1)!;
        const url = new URL(request.url);

        expect(token.access_token).toBe('long');
        expect(request.method).toBe('GET');
        expect(url.origin + url.pathname).toBe(`${INSTAGRAM_GRAPH_URL}refresh_access_token`);
        expect(url.searchParams.get('grant_type')).toBe('ig_refresh_token');
        expect(url.searchParams.get('access_token')).toBe('long');
        expect(url.searchParams.has('client_secret')).toBe(false);
        expect(authorizationOf(transport)).toBeNull();
    });

    it('should keep the secrets out of a thrown error', async () => {
        const { client } = setup(400);

        const error = await client.longLivedToken.exchange({
            access_token: 'short-token',
            client_secret: 'the-secret',
        }).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(400);
        expect(error.message).not.toContain('the-secret');
        expect(error.message).not.toContain('short-token');
        expect(error.request.url).not.toContain('the-secret');
        expect(error.request.url).not.toContain('short-token');
        expect(error.request.headers).toBeUndefined();
    });

    it('should keep the token out of a thrown refresh error', async () => {
        const { client } = setup(400);

        const error = await client.longLivedToken.refresh({ access_token: 'long-token' }).catch((e) => e);

        expect(error.message).not.toContain('long-token');
        expect(error.request.url).not.toContain('long-token');
    });
    it('should keep the secrets out of a thrown redirect error', async () => {
        const { client } = setup(302);

        const error = await client.longLivedToken.exchange({
            access_token: 'short-token',
            client_secret: 'the-secret',
        }).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(302);
        expect(error.request.url).toBe(`${INSTAGRAM_GRAPH_URL}access_token`);
        expect(error.message).toContain(`(GET ${INSTAGRAM_GRAPH_URL}access_token)`);
        expect(error.message).not.toContain('the-secret');
        expect(error.message).not.toContain('short-token');
        expect(JSON.stringify(error)).not.toContain('the-secret');
        expect(JSON.stringify(error)).not.toContain('short-token');
    });
});
