/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { TransportRequest } from 'hapic';
import { HeaderName, MemoryTransport, isHttpResponseError } from 'hapic';
import type { Options } from '../../src';
import { TiktokClient } from '../../src';

function createTransport(status = 200) {
    return new MemoryTransport({
        fetch: () => ({
            status,
            headers: { [HeaderName.CONTENT_TYPE]: 'application/json' },
            body: status === 200 ?
                { data: {}, error: { code: 'ok' } } :
                { error: { code: 'access_token_invalid' } },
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

const SOURCE = { source: 'PULL_FROM_URL', video_url: 'https://v.test/a.mp4' } as const;

describe('src/module', () => {
    describe('token', () => {
        it('attaches options.token to the API origin only', async () => {
            const transport = createTransport();
            const client = new TiktokClient({ request: { transport }, options: { token: 't' } });

            await client.creator.getInfo();
            await client.get('https://elsewhere.test/x');

            expect(transport.requests.map(authorizationOf)).toEqual(['Bearer t', null]);
        });

        it('calls a token function per request', async () => {
            const transport = createTransport();
            const tokens = ['a', 'b'];
            const client = new TiktokClient({
                request: { transport },
                options: { token: async () => tokens.shift() as string },
            });

            await client.creator.getInfo();
            await client.creator.getInfo();

            expect(transport.requests.map(authorizationOf)).toEqual(['Bearer a', 'Bearer b']);
        });

        it('sets and unsets the token', async () => {
            const transport = createTransport();
            const client = new TiktokClient({ request: { transport } });

            client.setToken('set');
            expect(client.options.token).toBe('set');
            await client.creator.getInfo();

            client.unsetToken();
            expect(client.options.token).toBeUndefined();
            await client.creator.getInfo();

            expect(transport.requests.map(authorizationOf)).toEqual(['Bearer set', null]);
        });

        it('prefers a per-call token on every domain method and keeps options.token', async () => {
            const transport = createTransport();
            const client = new TiktokClient({ request: { transport }, options: { token: 'default' } });

            await client.creator.getInfo({ token: 'a' });
            await client.publish.initDirectPost({
                post_info: { privacy_level: 'SELF_ONLY' },
                source_info: SOURCE,
            }, { token: () => 'b' });
            await client.publish.initInboxUpload({ source_info: SOURCE }, { token: async () => 'c' });
            await client.publish.getStatus('p', { token: 'd' });
            await client.creator.getInfo();

            expect(transport.requests.map(authorizationOf)).toEqual([
                'Bearer a',
                'Bearer b',
                'Bearer c',
                'Bearer d',
                'Bearer default',
            ]);
            expect(client.options.token).toBe('default');
            expect(transport.requests.every((request) => !('token' in request) && !('bearerToken' in request))).toBe(true);
        });

        it('keeps concurrent per-call tokens of one client apart', async () => {
            const transport = createTransport();
            const client = new TiktokClient({ request: { transport }, options: { token: 'default' } });

            await Promise.all([
                client.publish.getStatus('slow', {
                    token: async () => {
                        await sleep(20);

                        return 'user-a';
                    },
                }),
                client.publish.getStatus('fast', { token: 'user-b' }),
                client.publish.getStatus('none'),
            ]);

            const byId = Object.fromEntries(transport.requests.map((request) => [
                JSON.parse(String(request.body)).publish_id,
                authorizationOf(request),
            ]));

            expect(byId).toEqual({
                slow: 'Bearer user-a',
                fast: 'Bearer user-b',
                none: 'Bearer default',
            });
            expect(client.options.token).toBe('default');
        });

        it('keeps an Authorization header the request sets', async () => {
            const transport = createTransport();
            const client = new TiktokClient({ request: { transport }, options: { token: 't' } });

            await client.get('v2/user/info/', { headers: { Authorization: 'Bearer own' } });

            expect(authorizationOf(transport.requests.at(-1)!)).toBe('Bearer own');
        });

        it('strips the Authorization header from a thrown error', async () => {
            const transport = createTransport(403);
            const client = new TiktokClient({ request: { transport }, options: { token: 't' } });

            const error = await client.creator.getInfo({ token: 'per-call' }).catch((e) => e);

            expect(isHttpResponseError(error)).toBe(true);
            expect(error.response.status).toBe(403);
            expect(error.request.headers).toBeUndefined();
            expect(JSON.stringify(error)).not.toContain('per-call');
        });
    });

    describe('options', () => {
        it('shares the passed options object with the client and all domains', () => {
            const options: Options = {};
            const client = new TiktokClient({ options });

            expect(client.options).toBe(options);

            client.setToken('t');
            expect(options.token).toBe('t');
        });
    });
});
