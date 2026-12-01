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
});
