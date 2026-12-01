/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { createClientError } from 'hapic';
import { redactClientError } from '../../../src/utils';

describe('src/utils/redact', () => {
    it('should drop the query and the request details of an error', () => {
        const error = createClientError({
            request: {
                method: 'PUT',
                url: 'https://up.test/session?upload_id=secret',
                headers: new Headers({ Authorization: 'x' }),
            },
            response: new Response('', { status: 500 }) as any,
        });
        const output = redactClientError(error);

        expect(output.request.url).toBe('https://up.test/session');
        expect(output.request.method).toBe('PUT');
        expect(output.request.headers).toBeUndefined();
        expect(output.message).not.toContain('secret');
        expect(output.status).toBe(500);
    });

    it('should turn an unparsable URL into an empty one', () => {
        const output = redactClientError(createClientError({
            request: { url: 'not a url' },
            error: new Error('boom'),
        }));

        expect(output.request.url).toBe('');
        expect(output.message).not.toContain('not a url');
    });

    it('should strip the response URL, also of a frozen response', () => {
        const url = 'https://up.test/session?upload_id=secret';

        for (const freeze of [false, true]) {
            const response = Object.assign(new Response('', { status: 404 }), { data: { a: 1 } });

            Object.defineProperty(response, 'url', { value: url, configurable: true });

            if (freeze) {
                Object.freeze(response);
            }

            const output = redactClientError(createClientError({
                request: { method: 'PUT', url },
                response: response as any,
            }));

            expect(output.response!.url).toBe('https://up.test/session');
            expect(output.response!.status).toBe(404);
            expect(output.response!.data).toEqual({ a: 1 });
            expect(output.status).toBe(404);
            expect(JSON.stringify(output.response)).not.toContain('secret');
        }
    });
});
