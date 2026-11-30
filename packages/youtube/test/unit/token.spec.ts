/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { HeaderName, MemoryTransport, isHttpResponseError } from 'hapic';
import { YoutubeClient } from '../../src';

function createTransport(status = 200) {
    return new MemoryTransport({
        fetch: () => ({
            status,
            headers: { [HeaderName.CONTENT_TYPE]: 'application/json' },
            body: status === 200 ? { items: [] } : { error: { code: status } },
        }),
    });
}

function headersOf(transport: MemoryTransport, index = -1) {
    return transport.requests.at(index)!.headers as Headers;
}

describe('src/utils/token', () => {
    it('should attach a string token to the API origins only', async () => {
        const transport = createTransport();
        const client = new YoutubeClient({ request: { transport }, options: { token: 't' } });

        await client.channel.getMany({ part: 'id', mine: true });
        expect(headersOf(transport).get('Authorization')).toBe('Bearer t');

        await client.get('https://elsewhere.test/x');
        expect(transport.requests.at(-1)!.url).toBe('https://elsewhere.test/x');
        expect(headersOf(transport).get('Authorization')).toBeNull();
    });

    it('should call a token provider per request', async () => {
        const transport = createTransport();
        const tokens = ['a', 'b'];
        const client = new YoutubeClient({
            request: { transport },
            options: { token: async () => tokens.shift() as string },
        });

        await client.channel.getMany({ part: 'id', mine: true });
        await client.channel.getMany({ part: 'id', mine: true });

        expect(headersOf(transport, 0).get('Authorization')).toBe('Bearer a');
        expect(headersOf(transport, 1).get('Authorization')).toBe('Bearer b');
    });

    it('should send the API key header', async () => {
        const transport = createTransport();
        const client = new YoutubeClient({ request: { transport }, options: { apiKey: 'k' } });

        await client.channel.getMany({ part: 'id', id: 'UC1' });

        expect(headersOf(transport).get('x-goog-api-key')).toBe('k');
        expect(headersOf(transport).get('Authorization')).toBeNull();
    });

    it('should keep an Authorization header the request sets', async () => {
        const transport = createTransport();
        const client = new YoutubeClient({ request: { transport }, options: { token: 't', apiKey: 'k' } });

        await client.get('channels', { headers: { Authorization: 'Bearer own' } });

        expect(headersOf(transport).get('Authorization')).toBe('Bearer own');
    });

    it('should send the API key header next to an Authorization header the request sets', async () => {
        const transport = createTransport();
        const client = new YoutubeClient({ request: { transport }, options: { token: 't', apiKey: 'k' } });

        await client.get('channels', { headers: { Authorization: 'Bearer own' } });

        expect(headersOf(transport).get('Authorization')).toBe('Bearer own');
        expect(headersOf(transport).get('x-goog-api-key')).toBe('k');
    });

    it('should strip the Authorization header from a thrown error', async () => {
        const transport = createTransport(403);
        const client = new YoutubeClient({ request: { transport }, options: { token: 't' } });

        const error = await client.channel.getMany({ part: 'id', mine: true }).catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(403);
        expect(error.request.headers).toBeUndefined();
    });
});
