/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { ClientError } from 'hapic';
import { MemoryTransport, createClient, isHttpResponseError } from 'hapic';
import { OAuth2Client } from '../../../src';

function setup(redirect?: RequestRedirect) {
    const transport = new MemoryTransport({
        fetch: (request) => {
            if (request.url.endsWith('/redirect')) {
                return {
                    body: {
                        access_token: 'followed', 
                        active: true, 
                        sub: 'x', 
                    }, 
                };
            }

            return {
                status: 302,
                headers: { location: 'https://evil.example.com/redirect' },
            };
        },
    });

    const client = new OAuth2Client({
        request: createClient({
            baseURL: 'https://auth.example.com/',
            transport,
            ...(redirect ? { redirect } : {}),
        }).toOptions(),
        options: { clientId: 'client', clientSecret: 'secret' },
    });

    return { client, transport };
}

async function catchError(promise: Promise<unknown>) : Promise<ClientError> {
    try {
        await promise;
    } catch (e) {
        return e as ClientError;
    }

    throw new Error('expected a rejection');
}

describe('src/domains (redirect)', () => {
    it('should reject a 3xx of every endpoint with redirect manual', async () => {
        const { client, transport } = setup('manual');

        const calls : (() => Promise<unknown>)[] = [
            () => client.token.createWithClientCredentials(),
            () => client.token.createWithRefreshToken({ refresh_token: 'r' }),
            () => client.token.revoke({ token: 't' }),
            () => client.token.introspect({ token: 't' }),
            () => client.userInfo.get('t'),
            () => client.deviceAuthorization.create(),
        ];

        for (const call of calls) {
            const error = await catchError(call());

            expect(isHttpResponseError(error)).toBe(true);
            expect(error.response?.status).toBe(302);
            expect(error.request.url).toMatch(/^https:\/\/auth\.example\.com\//);
            expect(JSON.stringify(error)).not.toContain('secret');
        }

        expect(transport.requests).toHaveLength(calls.length);
    });

    it('should keep resolving a 2xx without redirect manual', async () => {
        const transport = new MemoryTransport({ fetch: () => ({ body: { access_token: 'a', expires_in: 60 } }) });
        const client = new OAuth2Client({ request: createClient({ baseURL: 'https://auth.example.com/', transport }).toOptions() });

        const token = await client.token.createWithClientCredentials();

        expect(token.access_token).toBe('a');
    });
});
