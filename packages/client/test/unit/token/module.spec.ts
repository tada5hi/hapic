/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { BearerToken, TransportRequest } from '../../../src';
import {
    Client,
    HookName,
    MemoryTransport,
    createBearerTokenHook,
} from '../../../src';

function setup(
    options: { token?: BearerToken },
    extra: { origins?: () => (string | undefined)[], headers?: () => Record<string, string> } = {},
) {
    const transport = new MemoryTransport();
    const client = new Client({ baseURL: 'https://api.example.com/v1/', transport });

    client.on(HookName.REQUEST, createBearerTokenHook({
        options,
        origins: extra.origins ?? (() => [client.getBaseURL(), 'https://upload.example.com/x']),
        headers: extra.headers,
    }));

    const header = (index: number, name: string) => (
        (transport.requests[index] as TransportRequest).headers as Headers
    ).get(name);

    return {
        client,
        transport,
        header,
    };
}

describe('src/token', () => {
    it('should send the options token to the API origin', async () => {
        const { client, header } = setup({ token: 'abc' });

        await client.get('videos');

        expect(header(0, 'authorization')).toBe('Bearer abc');
    });

    it('should resolve a token function on every request', async () => {
        let count = 0;
        const { client, header } = setup({ token: async () => `t${++count}` });

        await client.get('videos');
        await client.get('videos');

        expect(header(0, 'authorization')).toBe('Bearer t1');
        expect(header(1, 'authorization')).toBe('Bearer t2');
    });

    it('should read the options object by reference', async () => {
        const options : { token?: BearerToken } = {};
        const { client, header } = setup(options);

        await client.get('videos');
        options.token = 'later';
        await client.get('videos');
        delete options.token;
        await client.get('videos');

        expect(header(0, 'authorization')).toBeNull();
        expect(header(1, 'authorization')).toBe('Bearer later');
        expect(header(2, 'authorization')).toBeNull();
    });

    it('should prefer the per-request token over the options token', async () => {
        const { client, header } = setup({ token: 'default' });

        await client.get('videos', { bearerToken: 'call' });
        await client.get('videos', { bearerToken: () => 'fn' });
        await client.get('videos');

        expect(header(0, 'authorization')).toBe('Bearer call');
        expect(header(1, 'authorization')).toBe('Bearer fn');
        expect(header(2, 'authorization')).toBe('Bearer default');
    });

    it('should keep concurrent per-request tokens apart', async () => {
        const transport = new MemoryTransport({
            fetch: async (request) => {
                await new Promise((resolve) => {
                    setTimeout(resolve, request.url.endsWith('a') ? 20 : 0);
                });

                return { body: { auth: (request.headers as Headers).get('authorization') } };
            },
        });
        const options : { token?: BearerToken } = { token: 'default' };
        const client = new Client({ baseURL: 'https://api.example.com/', transport });

        client.on(HookName.REQUEST, createBearerTokenHook({ options, origins: () => [client.getBaseURL()] }));

        const [a, b] = await Promise.all([
            client.get('a', {
                bearerToken: async () => {
                    await new Promise((resolve) => {
                        setTimeout(resolve, 10);
                    });

                    return 'user-a';
                },
            }),
            client.get('b', { bearerToken: 'user-b' }),
        ]);

        expect(a.data).toEqual({ auth: 'Bearer user-a' });
        expect(b.data).toEqual({ auth: 'Bearer user-b' });
        expect(options.token).toBe('default');
    });

    it('should send no token to a foreign origin, also not a per-request one', async () => {
        const { client, header } = setup({ token: 'abc' }, { headers: () => ({ 'x-api-key': 'k' }) });

        await client.get('https://evil.example.com/videos');
        await client.get('https://evil.example.com/videos', { bearerToken: 'call' });
        await client.get('http://api.example.com/v1/videos');

        for (let i = 0; i < 3; i++) {
            expect(header(i, 'authorization')).toBeNull();
            expect(header(i, 'x-api-key')).toBeNull();
        }
    });

    it('should send the token to every listed origin', async () => {
        const { client, header } = setup({ token: 'abc' });

        await client.put('https://upload.example.com/session?id=1', 'x');

        expect(header(0, 'authorization')).toBe('Bearer abc');
    });

    it('should send no token for a relative URL without base URL', async () => {
        const transport = new MemoryTransport();
        const client = new Client({ transport });

        client.on(HookName.REQUEST, createBearerTokenHook({
            options: { token: 'abc' },
            origins: () => [client.getBaseURL(), 'not a url'],
        }));

        await client.get('videos');

        expect((transport.requests[0]!.headers as Headers).get('authorization')).toBeNull();
    });

    it('should keep an own Authorization header and still add the extra headers', async () => {
        const { client, header } = setup({ token: 'abc' }, { headers: () => ({ 'x-api-key': 'k' }) });

        await client.get('videos', { headers: { Authorization: 'Basic Zm9v' } });
        await client.get('videos', { headers: { authorization: 'Bearer own' }, bearerToken: 'call' });
        await client.get('videos');

        expect(header(0, 'authorization')).toBe('Basic Zm9v');
        expect(header(0, 'x-api-key')).toBe('k');
        expect(header(1, 'authorization')).toBe('Bearer own');
        expect(header(2, 'authorization')).toBe('Bearer abc');
        expect(header(2, 'x-api-key')).toBe('k');
    });

    it('should keep an Authorization header set on the client', async () => {
        const { client, header } = setup({ token: 'abc' });

        client.setAuthorizationHeader({ type: 'Bearer', token: 'client' });
        await client.get('videos');

        expect(header(0, 'authorization')).toBe('Bearer client');
    });

    it('should keep an extra header the request sets itself', async () => {
        const { client, header } = setup({}, { headers: () => ({ 'x-api-key': 'k' }) });

        await client.get('videos', { headers: { 'x-api-key': 'own' } });

        expect(header(0, 'x-api-key')).toBe('own');
        expect(header(0, 'authorization')).toBeNull();
    });

    it('should send no header for an empty token', async () => {
        const { client, header } = setup({ token: '' });

        await client.get('videos');
        await client.get('videos', { bearerToken: async () => '' });

        expect(header(0, 'authorization')).toBeNull();
        expect(header(1, 'authorization')).toBeNull();
    });

    it('should reject the request when the token function throws', async () => {
        const { client, transport } = setup({
            token: () => {
                throw new Error('no token');
            },
        });

        await expect(client.get('videos')).rejects.toThrow('no token');
        expect(transport.requests).toHaveLength(0);
    });

    it('should never pass the token option to the transport', async () => {
        const { client, transport } = setup({});

        await client.get('videos', { bearerToken: 'call' });
        await client.get('https://evil.example.com/', { bearerToken: 'call' });

        expect(transport.requests[0]).not.toHaveProperty('bearerToken');
        expect(transport.requests[1]).not.toHaveProperty('bearerToken');
        expect(Object.getOwnPropertySymbols(transport.requests[0])).toEqual([]);
    });

    it('should send no token for a call with an empty per-request token', async () => {
        const { client, header } = setup({ token: 'abc' });

        await client.get('videos', { bearerToken: '' });
        await client.get('videos', { bearerToken: () => '' });
        await client.get('videos');

        expect(header(0, 'authorization')).toBeNull();
        expect(header(1, 'authorization')).toBeNull();
        expect(header(2, 'authorization')).toBe('Bearer abc');
    });

    it('should ignore a bearer token given as client default', async () => {
        const transport = new MemoryTransport();
        const client = new Client({
            baseURL: 'https://api.example.com/',
            transport,
            bearerToken: 'default',
        } as Record<string, any>);

        client.on(HookName.REQUEST, createBearerTokenHook({
            options: { token: 'options' },
            origins: () => [client.getBaseURL()],
        }));

        expect(client.defaults).not.toHaveProperty('bearerToken');

        (client.defaults as Record<string, any>).bearerToken = 'late';
        await client.get('videos');

        expect((transport.requests[0]!.headers as Headers).get('authorization')).toBe('Bearer options');
        expect(client.toOptions()).not.toHaveProperty('bearerToken');
    });

    it('should replace its own header with a refreshed token on a retry', async () => {
        const options : { token?: BearerToken } = { token: 'old' };
        const transport = new MemoryTransport({
            fetch: (request) => {
                const auth = (request.headers as Headers).get('authorization');

                return auth === 'Bearer new' ?
                    { body: { ok: true } } :
                    { status: 401, body: { error: 'expired' } };
            },
        });
        const client = new Client({ baseURL: 'https://api.example.com/', transport });

        client.on(HookName.REQUEST, createBearerTokenHook({ options, origins: () => [client.getBaseURL()] }));
        client.on(HookName.RESPONSE_ERROR, (error) => {
            if (error.response?.status === 401 && options.token === 'old') {
                options.token = 'new';

                return error.request;
            }

            throw error;
        });

        const response = await client.get('videos');

        expect(response.data).toEqual({ ok: true });
        expect(transport.requests.map((r) => (r.headers as Headers).get('authorization')))
            .toEqual(['Bearer old', 'Bearer new']);
    });

    it('should keep an own header an error hook sets for the retry', async () => {
        const transport = new MemoryTransport({
            fetch: (request) => ((request.headers as Headers).get('authorization') === 'Basic b3du' ?
                { body: {} } :
                { status: 401 }),
        });
        const client = new Client({ baseURL: 'https://api.example.com/', transport });

        client.on(HookName.REQUEST, createBearerTokenHook({ options: { token: 'abc' }, origins: () => [client.getBaseURL()] }));
        client.on(HookName.RESPONSE_ERROR, (error) => {
            if (transport.requests.length > 1) {
                throw error;
            }

            (error.request.headers as Headers).set('authorization', 'Basic b3du');

            return error.request;
        });

        await client.get('videos');

        expect((transport.requests[1]!.headers as Headers).get('authorization')).toBe('Basic b3du');
    });

    it('should send none of its headers on a retry to a foreign origin', async () => {
        const transport = new MemoryTransport({
            fetch: (request) => (request.url.startsWith('https://other.example.com') ?
                { body: {} } :
                { status: 503 }),
        });
        const client = new Client({ baseURL: 'https://api.example.com/', transport });

        client.on(HookName.REQUEST, createBearerTokenHook({
            options: { token: 'abc' },
            origins: () => [client.getBaseURL()],
            headers: () => ({ 'x-api-key': 'key' }),
        }));
        client.on(HookName.RESPONSE_ERROR, (error) => {
            if (transport.requests.length > 1) {
                throw error;
            }

            error.request.url = 'https://other.example.com/videos';

            return error.request;
        });

        await client.get('videos');

        const retry = transport.requests[1]!.headers as Headers;

        expect(retry.get('authorization')).toBeNull();
        expect(retry.get('x-api-key')).toBeNull();
    });

    it('should keep an extra header an error hook replaces for the retry', async () => {
        const transport = new MemoryTransport({
            fetch: (request) => ((request.headers as Headers).get('x-api-key') === 'own' ?
                { body: {} } :
                { status: 401 }),
        });
        const client = new Client({ baseURL: 'https://api.example.com/', transport });

        client.on(HookName.REQUEST, createBearerTokenHook({
            options: {},
            origins: () => [client.getBaseURL()],
            headers: () => ({ 'x-api-key': 'key' }),
        }));
        client.on(HookName.RESPONSE_ERROR, (error) => {
            if (transport.requests.length > 1) {
                throw error;
            }

            (error.request.headers as Headers).set('x-api-key', 'own');

            return error.request;
        });

        await client.get('videos');

        expect((transport.requests[1]!.headers as Headers).get('x-api-key')).toBe('own');
    });
});
