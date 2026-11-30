/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { isHttpResponseError } from 'hapic';
import { YoutubeClient } from '../../src';
import type { FakeServer } from '../utils/fake-server';
import { createFakeServer } from '../utils/fake-server';

describe('src/redirect', () => {
    const servers: FakeServer[] = [];

    afterEach(async () => {
        await Promise.all(servers.splice(0).map((server) => server.close()));
    });

    it('should not follow a redirect', async () => {
        const target = await createFakeServer(() => ({ status: 200, body: '{}' }));
        const origin = await createFakeServer(() => ({
            status: 302,
            headers: { Location: `${target.url}x` },
        }));

        servers.push(target, origin);

        const client = new YoutubeClient({
            request: { baseURL: origin.url },
            options: { token: 't' },
        });

        const error = await client.channel.getMany({ part: 'id', mine: true }).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(302);
        expect(origin.requests).toHaveLength(1);
        expect(origin.requests[0].headers.authorization).toBe('Bearer t');
        expect(target.requests).toHaveLength(0);
    });
});
