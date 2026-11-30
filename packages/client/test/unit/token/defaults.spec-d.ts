/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { ClientOptionsInput, IClient, RequestBaseOptions } from '../../../src';
import { Client } from '../../../src';

describe('src/token (bearerToken types)', () => {
    it('should not accept a bearer token as client default', () => {
        const client = new Client();
        const contract : IClient = client;

        // @ts-expect-error bearerToken is per request only
        client.defaults.bearerToken = 'token';
        // @ts-expect-error bearerToken is per request only
        contract.defaults.bearerToken = 'token';

        expectTypeOf<ClientOptionsInput>().not.toHaveProperty('bearerToken');
        expectTypeOf(client.defaults).not.toHaveProperty('bearerToken');
    });

    it('should accept a bearer token per request', () => {
        expectTypeOf<RequestBaseOptions>().toHaveProperty('bearerToken');
        expectTypeOf(new Client().get).toBeCallableWith('videos', { bearerToken: 'token' });
    });
});
