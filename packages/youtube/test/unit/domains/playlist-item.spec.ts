/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { HeaderName, MemoryTransport, isHttpResponseError } from 'hapic';
import { YoutubeClient } from '../../../src';

function setup(status = 200, body: unknown = {
    kind: 'youtube#playlistItemListResponse',
    etag: 'e',
    nextPageToken: 'n',
    items: [{ id: 'PI1', contentDetails: { videoId: 'V1' } }],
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

describe('src/domains/playlist-item', () => {
    it('should list the items of a playlist', async () => {
        const { transport, client } = setup();

        const response = await client.playlistItem.getMany({
            part: ['contentDetails', 'snippet'],
            playlistId: 'UU1',
            maxResults: 50,
            pageToken: 'p',
        });
        const url = new URL(transport.requests.at(-1)!.url);

        expect(url.pathname).toBe('/youtube/v3/playlistItems');
        expect(url.searchParams.get('part')).toBe('contentDetails,snippet');
        expect(url.searchParams.get('playlistId')).toBe('UU1');
        expect(url.searchParams.get('maxResults')).toBe('50');
        expect(url.searchParams.get('pageToken')).toBe('p');
        expect(response.nextPageToken).toBe('n');
        expect(response.items[0].contentDetails?.videoId).toBe('V1');
    });

    it('should reject a 4xx with an HttpResponseError that keeps the body', async () => {
        const { client } = setup(404, { error: { code: 404, message: 'playlistNotFound' } });

        const error = await client.playlistItem.getMany({ part: 'id', playlistId: 'x' }).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(404);
        expect(error.response.data.error.message).toBe('playlistNotFound');
    });
});
