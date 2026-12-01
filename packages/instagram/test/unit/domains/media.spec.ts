/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { HeaderName, MemoryTransport, isHttpResponseError } from 'hapic';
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

describe('src/domains/media', () => {
    it('should publish a container once', async () => {
        const { transport, client } = setup({ id: 'm1' });

        const media = await client.media.publish('178', 'c1');
        const request = transport.requests.at(-1)!;

        expect(media.id).toBe('m1');
        expect(transport.requests.length).toBe(1);
        expect(request.method).toBe('POST');
        expect(new URL(request.url).pathname).toBe('/v27.0/178/media_publish');
        expect(JSON.parse(request.body as string)).toEqual({ creation_id: 'c1' });
    });

    it('should reject a publish 400 with the response kept', async () => {
        const { transport, client } = setup({ error: { code: 9007, message: 'not ready' } }, 400);

        const error = await client.media.publish('178', 'c1').catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(400);
        expect(error.response.data.error.code).toBe(9007);
        expect(transport.requests.length).toBe(1);
    });

    it('should read a media permalink', async () => {
        const { transport, client } = setup({ id: 'm1', permalink: 'https://instagram.test/reel/x' });

        const media = await client.media.getOne('m1');
        const url = new URL(transport.requests.at(-1)!.url);

        expect(media.permalink).toBe('https://instagram.test/reel/x');
        expect(url.pathname).toBe('/v27.0/m1');
        expect(url.searchParams.get('fields')).toBe('id,permalink');
    });

    it('should read a media object with the fields of the query', async () => {
        const { transport, client } = setup({ id: 'm1', caption: 'c' });

        await client.media.getOne('m1', { fields: ['id', 'caption'] });

        expect(new URL(transport.requests.at(-1)!.url).searchParams.get('fields')).toBe('id,caption');
    });

    it('should list media with fields and limit', async () => {
        const { transport, client } = setup({ data: [{ id: 'm1' }], paging: { cursors: { after: 'a' } } });

        const list = await client.media.getMany('178', { limit: 50 });
        const url = new URL(transport.requests.at(-1)!.url);

        expect(list.data[0].id).toBe('m1');
        expect(url.pathname).toBe('/v27.0/178/media');
        expect(url.searchParams.get('fields')).toBe('id,caption,timestamp,permalink,media_type');
        expect(url.searchParams.get('limit')).toBe('50');
        expect(url.searchParams.has('after')).toBe(false);
    });

    it('should pass the paging and time cursors', async () => {
        const { transport, client } = setup({ data: [] });

        await client.media.getMany('178', {
            fields: ['id'],
            after: 'a',
            before: 'b',
            since: 1,
            until: 2,
        });

        const url = new URL(transport.requests.at(-1)!.url);

        expect(url.searchParams.get('fields')).toBe('id');
        expect(url.searchParams.get('after')).toBe('a');
        expect(url.searchParams.get('before')).toBe('b');
        expect(url.searchParams.get('since')).toBe('1');
        expect(url.searchParams.get('until')).toBe('2');
    });
});
