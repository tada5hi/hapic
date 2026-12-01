/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { inspect } from 'node:util';
import { isHttpResponseError } from 'hapic';
import { InstagramClient } from '../../src';
import type { FakeServer } from '../utils/fake-server';
import { createFakeServer } from '../utils/fake-server';

describe('src/module (real fetch)', () => {
    const servers: FakeServer[] = [];

    afterEach(async () => {
        await Promise.all(servers.splice(0).map((server) => server.close()));
    });

    async function setup(status: number) {
        const target = await createFakeServer(() => ({ status: 200, body: '{}' }));
        const origin = await createFakeServer(() => ({
            status,
            headers: { Location: `${target.url}x` },
        }));

        servers.push(target, origin);

        return { target, origin };
    }

    it.each([302, 307])('should not follow a %s of the API', async (status) => {
        const { target, origin } = await setup(status);
        const client = new InstagramClient({
            request: { baseURL: origin.url },
            options: { token: 'default' },
        });

        const error = await client.media.getOne('m', {}, { token: 'per-call' }).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(status);
        expect(JSON.stringify(error)).not.toContain('per-call');
        expect(origin.requests).toHaveLength(1);
        expect(origin.requests[0].headers.authorization).toBe('Bearer per-call');
        expect(target.requests).toHaveLength(0);
        expect(client.options.token).toBe('default');
    });

    it('should send no token, options or per-call, to another origin', async () => {
        const { target, origin } = await setup(200);
        const client = new InstagramClient({
            request: { baseURL: origin.url },
            options: { token: 'default' },
        });

        await client.get(`${target.url}a`);
        await client.get(`${target.url}b`, { bearerToken: 'per-call' });

        expect(target.requests.map((request) => request.headers.authorization)).toEqual([undefined, undefined]);
    });

    it('should not follow a redirect of a long-lived token call nor leak its secrets', async () => {
        const { target, origin } = await setup(302);
        const client = new InstagramClient({
            request: { baseURL: origin.url },
            options: { token: 'api-token' },
        });

        const error = await client.longLivedToken.exchange({
            access_token: 'short-token',
            client_secret: 'the-secret',
        }).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(302);
        expect(error.request.url).toBe(`${origin.url}access_token`);
        expect(error.response.url).toBe(`${origin.url}access_token`);
        expect(inspect(error, { depth: 5 })).not.toContain('the-secret');
        expect(inspect(error, { depth: 5 })).not.toContain('short-token');
        expect(JSON.stringify(error)).not.toContain('the-secret');
        expect(JSON.stringify(error)).not.toContain('short-token');
        expect(origin.requests[0].headers.authorization).toBeUndefined();
        expect(target.requests).toHaveLength(0);
    });
});
