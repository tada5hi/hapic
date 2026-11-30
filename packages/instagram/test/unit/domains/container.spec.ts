/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { HeaderName, MemoryTransport } from 'hapic';
import { InstagramClient } from '../../../src';

function setup(body: unknown, status = 200) {
    const transport = new MemoryTransport({
        fetch: () => ({
            status,
            headers: { [HeaderName.CONTENT_TYPE]: 'application/json' },
            body: body as any,
        }),
    });

    return {
        transport,
        client: new InstagramClient({
            request: { transport },
            options: { token: 't' },
        }),
    };
}

describe('src/domains/container', () => {
    it('should create a Reel container', async () => {
        const { transport, client } = setup({ id: 'c1' });

        const container = await client.container.createReel('178', {
            video_url: 'https://cdn.test/v.mp4',
            caption: 'c',
            share_to_feed: true,
        });
        const request = transport.requests.at(-1)!;

        expect(container.id).toBe('c1');
        expect(request.method).toBe('POST');
        expect(new URL(request.url).pathname).toBe('/v27.0/178/media');
        expect((request.headers as Headers).get('Content-Type')).toContain('application/json');
        expect(JSON.parse(request.body as string)).toEqual({
            media_type: 'REELS',
            video_url: 'https://cdn.test/v.mp4',
            caption: 'c',
            share_to_feed: true,
        });
    });

    it('should read a container status', async () => {
        const { transport, client } = setup({ id: 'c1', status_code: 'FINISHED' });

        const status = await client.container.getStatus('c1');
        const url = new URL(transport.requests.at(-1)!.url);

        expect(status).toEqual({ id: 'c1', status_code: 'FINISHED' });
        expect(transport.requests.at(-1)!.method).toBe('GET');
        expect(url.pathname).toBe('/v27.0/c1');
        expect(url.searchParams.get('fields')).toBe('status_code');
    });
    it('should keep media_type REELS against an input media_type', async () => {
        const { transport, client } = setup({ id: 'c1' });

        await client.container.createReel('178', {
            video_url: 'https://cdn.test/v.mp4',
            media_type: 'VIDEO',
        } as any);

        expect(JSON.parse(transport.requests.at(-1)!.body as string).media_type).toBe('REELS');
    });
});
