/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { HeaderName, MemoryTransport, isHttpResponseError } from 'hapic';
import { TiktokClient } from '../../src';

function createTransport(status = 200) {
    return new MemoryTransport({
        fetch: () => ({
            status,
            headers: { [HeaderName.CONTENT_TYPE]: 'application/json' },
            body: status === 200 ? { data: {} } : { error: { code: 'access_token_invalid' } },
        }),
    });
}

function headersOf(transport: MemoryTransport, index = -1) {
    return transport.requests.at(index)!.headers as Headers;
}

describe('src/utils/token', () => {
    it('attaches a string token to the API origin only', async () => {
        const transport = createTransport();
        const client = new TiktokClient({ request: { transport }, options: { token: 't' } });

        await client.get('v2/user/info/');
        expect(headersOf(transport).get('Authorization')).toBe('Bearer t');

        await client.get('https://elsewhere.test/x');
        expect(transport.requests.at(-1)!.url).toBe('https://elsewhere.test/x');
        expect(headersOf(transport).get('Authorization')).toBeNull();
    });

    it('calls a token provider per request', async () => {
        const transport = createTransport();
        const tokens = ['a', 'b'];
        const client = new TiktokClient({
            request: { transport },
            options: { token: async () => tokens.shift() as string },
        });

        await client.get('v2/user/info/');
        await client.get('v2/user/info/');

        expect(headersOf(transport, 0).get('Authorization')).toBe('Bearer a');
        expect(headersOf(transport, 1).get('Authorization')).toBe('Bearer b');
    });

    it('keeps an Authorization header the request sets', async () => {
        const transport = createTransport();
        const client = new TiktokClient({ request: { transport }, options: { token: 't' } });

        await client.get('v2/user/info/', { headers: { Authorization: 'Bearer own' } });

        expect(headersOf(transport).get('Authorization')).toBe('Bearer own');
    });

    it('strips the Authorization header from a thrown error', async () => {
        const transport = createTransport(403);
        const client = new TiktokClient({ request: { transport }, options: { token: 't' } });

        const error = await client.get('v2/user/info/').catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(403);
        expect(error.request.headers).toBeUndefined();
    });
});
