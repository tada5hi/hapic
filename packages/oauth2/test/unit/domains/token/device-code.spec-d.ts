/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { DeviceAuthorizationResponse, TokenDeviceCodeParameters, TokenGrantResponse } from '../../../../src';
import { TokenAPI } from '../../../../src';

describe('src/domains/token (device code types)', () => {
    it('should take a device authorization response with extension parameters', () => {
        const api = new TokenAPI();
        const authorization = {} as DeviceAuthorizationResponse;

        const poll = () => api.pollWithDeviceCode({ ...authorization, realm_name: 'master' });
        const create = () => api.createWithDeviceCode({ device_code: 'device', realm_name: 'master' });

        expectTypeOf(poll).returns.resolves.toEqualTypeOf<TokenGrantResponse & Partial<Record<never, never>>>();
        expectTypeOf(create).returns.resolves.toEqualTypeOf<TokenGrantResponse & Partial<Record<never, never>>>();
    });

    it('should require the device code', () => {
        const api = new TokenAPI();

        // @ts-expect-error device_code is missing
        const poll = () => api.pollWithDeviceCode({ realm_name: 'master' });

        expectTypeOf(poll).toBeFunction();
    });

    it('should let an extension narrow the device code only', () => {
        expectTypeOf<TokenDeviceCodeParameters<{ device_code: 'abc' }>['device_code']>().toEqualTypeOf<'abc'>();

        // @ts-expect-error device_code stays required
        const loosened : TokenDeviceCodeParameters<{ device_code?: string }> = {};

        expectTypeOf(loosened).not.toBeAny();
    });
});
