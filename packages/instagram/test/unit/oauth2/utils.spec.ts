/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { unwrapTokenAnswer } from '../../../src/oauth2/utils';

describe('src/oauth2/utils', () => {
    it('should unwrap the first entry of a data array', () => {
        expect(unwrapTokenAnswer({ data: [{ a: 1 }, { a: 2 }] })).toEqual({ a: 1 });
    });

    it('should return anything else as is', () => {
        const plain = { access_token: 't' };
        const empty = { data: [] };

        expect(unwrapTokenAnswer(plain)).toBe(plain);
        expect(unwrapTokenAnswer(empty)).toBe(empty);
        expect(unwrapTokenAnswer('x')).toBe('x');
        expect(unwrapTokenAnswer(null)).toBeNull();
    });
});
