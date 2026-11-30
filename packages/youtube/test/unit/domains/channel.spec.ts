/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { HeaderName, MemoryTransport, isHttpResponseError } from 'hapic';
import { YoutubeClient } from '../../../src';

function setup(status = 200, body: unknown = {
    kind: 'youtube#channelListResponse',
    etag: 'e',
    items: [{ id: 'UC1' }],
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

describe('src/domains/channel', () => {
    it('should list channels with comma-joined parts and ids', async () => {
        const { transport, client } = setup();

        const response = await client.channel.getMany({ part: ['contentDetails', 'snippet'], id: ['UC1', 'UC2'] });
        const url = new URL(transport.requests.at(-1)!.url);

        expect(transport.requests.at(-1)!.method).toBe('GET');
        expect(url.pathname).toBe('/youtube/v3/channels');
        expect(url.searchParams.get('part')).toBe('contentDetails,snippet');
        expect(url.searchParams.get('id')).toBe('UC1,UC2');
        expect(response.items[0].id).toBe('UC1');
    });

    it('should send mine=true', async () => {
        const { transport, client } = setup();

        await client.channel.getMany({
            part: 'id',
            mine: true,
            maxResults: 5,
            pageToken: 'p',
        });

        const url = new URL(transport.requests.at(-1)!.url);

        expect(url.searchParams.get('mine')).toBe('true');
        expect(url.searchParams.get('maxResults')).toBe('5');
        expect(url.searchParams.get('pageToken')).toBe('p');
    });

    it('should reject a 4xx with an HttpResponseError that keeps the body', async () => {
        const { client } = setup(403, { error: { code: 403, message: 'quota' } });

        const error = await client.channel.getMany({ part: 'id', mine: true }).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(403);
        expect(error.response.data.error.message).toBe('quota');
    });

    it('should reject a 3xx with a stripped error that names the absolute URL', async () => {
        const transport = new MemoryTransport({
            fetch: () => ({
                status: 302,
                headers: { [HeaderName.CONTENT_TYPE]: 'application/json', Location: 'https://elsewhere.test/x' },
                body: {} as any,
            }),
        });
        const client = new YoutubeClient({ request: { transport }, options: { token: 'the-token' } });

        const error = await client.channel.getMany({ part: 'id', mine: true }).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(302);
        expect(error.request.url).toBe('https://www.googleapis.com/youtube/v3/channels');
        expect(error.message).toContain('(GET https://www.googleapis.com/youtube/v3/channels)');
        expect(error.request.headers).toBeUndefined();
        expect(error.request.params).toBeUndefined();
        expect(JSON.stringify(error)).not.toContain('the-token');
    });
});
