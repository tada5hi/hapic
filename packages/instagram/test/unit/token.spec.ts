/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { HeaderName, MemoryTransport, isHttpResponseError } from 'hapic';
import { InstagramClient } from '../../src';

function createTransport(status = 200) {
    return new MemoryTransport({
        fetch: () => ({
            status,
            headers: { [HeaderName.CONTENT_TYPE]: 'application/json' },
            body: status === 200 ? { id: '1' } : { error: { code: status } },
        }),
    });
}

function headersOf(transport: MemoryTransport, index = -1) {
    return transport.requests.at(index)!.headers as Headers;
}

describe('src/utils/token', () => {
    it('should attach a string token to the API origin only', async () => {
        const transport = createTransport();
        const client = new InstagramClient({ request: { transport }, options: { token: 't' } });

        await client.user.getMe();
        expect(headersOf(transport).get('Authorization')).toBe('Bearer t');

        await client.get('https://elsewhere.test/x');
        expect(headersOf(transport).get('Authorization')).toBeNull();
    });

    it('should call a token provider per request', async () => {
        const transport = createTransport();
        const tokens = ['a', 'b'];
        const client = new InstagramClient({
            request: { transport },
            options: { token: async () => tokens.shift() as string },
        });

        await client.user.getMe();
        await client.user.getMe();

        expect(headersOf(transport, 0).get('Authorization')).toBe('Bearer a');
        expect(headersOf(transport, 1).get('Authorization')).toBe('Bearer b');
    });

    it('should keep an Authorization header the request sets', async () => {
        const transport = createTransport();
        const client = new InstagramClient({ request: { transport }, options: { token: 't' } });

        await client.get('v27.0/me', { headers: { Authorization: 'Bearer own' } });

        expect(headersOf(transport).get('Authorization')).toBe('Bearer own');
    });

    it('should strip the Authorization header from a thrown error', async () => {
        const transport = createTransport(400);
        const client = new InstagramClient({ request: { transport }, options: { token: 't' } });

        const error = await client.user.getMe().catch((e) => e);

        expect(isHttpResponseError(error)).toBe(true);
        expect(error.response.status).toBe(400);
        expect(error.request.headers).toBeUndefined();
    });
});
