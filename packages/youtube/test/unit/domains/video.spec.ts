/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { HeaderName, MemoryTransport, isHttpResponseError } from 'hapic';
import { YoutubeClient } from '../../../src';

function setup(status = 200, body: unknown = {
    kind: 'youtube#videoListResponse',
    etag: 'e',
    items: [{ id: 'V1', contentDetails: { duration: 'PT1M' } }],
}) {
    const transport = new MemoryTransport({
        fetch: () => ({
            status,
            headers: { [HeaderName.CONTENT_TYPE]: 'application/json' },
            body: body as any,
        }),
    });

    return { transport, client: new YoutubeClient({ request: { transport } }) };
}

describe('src/domains/video', () => {
    it('should list videos with comma-joined parts and ids', async () => {
        const { transport, client } = setup();

        const response = await client.video.getMany({ part: ['snippet', 'contentDetails'], id: ['V1', 'V2'] });
        const url = new URL(transport.requests.at(-1)!.url);

        expect(url.pathname).toBe('/youtube/v3/videos');
        expect(url.searchParams.get('part')).toBe('snippet,contentDetails');
        expect(url.searchParams.get('id')).toBe('V1,V2');
        expect(response.items[0].contentDetails?.duration).toBe('PT1M');
    });

    it('should accept a single id', async () => {
        const { transport, client } = setup();

        await client.video.getMany({ part: 'status', id: 'V1' });

        expect(new URL(transport.requests.at(-1)!.url).searchParams.get('id')).toBe('V1');
    });

    it('should reject a 4xx with an HttpResponseError that keeps the body', async () => {
        const { client } = setup(400, { error: { code: 400, message: 'bad' } });

        const error = await client.video.getMany({ part: 'id', id: 'V1' }).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(400);
        expect(error.response.data.error.message).toBe('bad');
    });
});
