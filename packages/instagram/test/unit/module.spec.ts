/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { TransportRequest } from 'hapic';
import { HeaderName, MemoryTransport, isHttpResponseError } from 'hapic';
import type { Options } from '../../src';
import { InstagramClient } from '../../src';

function createTransport(status = 200) {
    return new MemoryTransport({
        fetch: () => ({
            status,
            headers: { [HeaderName.CONTENT_TYPE]: 'application/json' },
            body: status === 200 ?
                { id: '1', data: [{ quota_usage: 0 }] } :
                { error: { code: status } },
        }),
    });
}

function authorizationOf(request: TransportRequest) {
    return (request.headers as Headers).get('Authorization');
}

function sleep(ms: number) {
    return new Promise<void>((resolve) => {
        setTimeout(resolve, ms);
    });
}

describe('src/module', () => {
    describe('token', () => {
        it('should send options.token to the API origin only', async () => {
            const transport = createTransport();
            const client = new InstagramClient({ request: { transport }, options: { token: 't' } });

            await client.user.getMe();
            await client.get('https://elsewhere.test/x');

            expect(transport.requests.map(authorizationOf)).toEqual(['Bearer t', null]);
        });

        it('should call a token function per request', async () => {
            const transport = createTransport();
            const tokens = ['a', 'b'];
            const client = new InstagramClient({
                request: { transport },
                options: { token: async () => tokens.shift() as string },
            });

            await client.user.getMe();
            await client.user.getMe();

            expect(transport.requests.map(authorizationOf)).toEqual(['Bearer a', 'Bearer b']);
        });

        it('should set and unset the token', async () => {
            const transport = createTransport();
            const client = new InstagramClient({ request: { transport } });

            client.setToken('set');
            expect(client.options.token).toBe('set');
            await client.user.getMe();

            client.unsetToken();
            expect(client.options.token).toBeUndefined();
            await client.user.getMe();

            expect(transport.requests.map(authorizationOf)).toEqual(['Bearer set', null]);
        });

        it('should prefer a per-call token on every domain method and keep options.token', async () => {
            const transport = createTransport();
            const client = new InstagramClient({ request: { transport }, options: { token: 'default' } });

            await client.container.createReel('u', { video_url: 'https://v.test/a.mp4' }, { token: 'a' });
            await client.container.getStatus('c', { token: () => 'b' });
            await client.media.publish('u', 'c', { token: async () => 'c' });
            await client.media.getOne('m', {}, { token: 'd' });
            await client.media.getMany('u', {}, { token: 'e' });
            await client.user.getMe({}, { token: 'f' });
            await client.user.getPublishingLimit('u', {}, { token: 'g' });
            await client.user.getMe();

            expect(transport.requests.map(authorizationOf)).toEqual([
                'Bearer a',
                'Bearer b',
                'Bearer c',
                'Bearer d',
                'Bearer e',
                'Bearer f',
                'Bearer g',
                'Bearer default',
            ]);
            expect(client.options.token).toBe('default');
            expect(transport.requests.every((request) => !('token' in request) && !('bearerToken' in request))).toBe(true);
        });

        it('should keep concurrent per-call tokens of one client apart', async () => {
            const transport = createTransport();
            const client = new InstagramClient({ request: { transport }, options: { token: 'default' } });

            await Promise.all([
                client.media.getOne('slow', {}, {
                    token: async () => {
                        await sleep(20);

                        return 'user-a';
                    },
                }),
                client.media.getOne('fast', {}, { token: 'user-b' }),
                client.media.getOne('none'),
            ]);

            const byId = Object.fromEntries(transport.requests.map((request) => [
                new URL(request.url).pathname.split('/').at(-1),
                authorizationOf(request),
            ]));

            expect(byId).toEqual({
                slow: 'Bearer user-a',
                fast: 'Bearer user-b',
                none: 'Bearer default',
            });
            expect(client.options.token).toBe('default');
        });

        it('should keep an Authorization header the request sets', async () => {
            const transport = createTransport();
            const client = new InstagramClient({ request: { transport }, options: { token: 't' } });

            await client.get('v27.0/me', { headers: { Authorization: 'Bearer own' } });

            expect(authorizationOf(transport.requests.at(-1)!)).toBe('Bearer own');
        });

        it('should strip the Authorization header from a thrown error', async () => {
            const transport = createTransport(400);
            const client = new InstagramClient({ request: { transport }, options: { token: 't' } });

            const error = await client.user.getMe({}, { token: 'per-call' }).catch((e) => e);

            expect(isHttpResponseError(error)).toBe(true);
            expect(error.response.status).toBe(400);
            expect(error.request.headers).toBeUndefined();
            expect(JSON.stringify(error)).not.toContain('per-call');
        });
    });

    describe('options', () => {
        it('should share the passed options object with the client and all domains', () => {
            const options: Options = {};
            const client = new InstagramClient({ options });

            expect(client.options).toBe(options);

            client.user.setOption('version', 'v1.0');
            expect(options.version).toBe('v1.0');

            client.setToken('t');
            expect(options.token).toBe('t');
        });
    });
});
