/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import {
    TIKTOK_API_URL,
    TiktokClient,
    TiktokError,
    createClient,
    isClient,
    isTiktokError,
} from '../../src';

describe('src/instance', () => {
    it('guards its own instances', () => {
        expect(isClient(createClient())).toBe(true);
        expect(isClient({})).toBe(false);
        expect(isTiktokError(new TiktokError())).toBe(true);
        expect(isTiktokError(new Error())).toBe(false);
    });

    it('defaults the base URL without mutating the provided config', () => {
        const input = {};

        expect(new TiktokClient(input).getBaseURL()).toBe(TIKTOK_API_URL);
        expect(input).toEqual({});
    });

    it('keeps a base URL of the request', () => {
        expect(new TiktokClient({ request: { baseURL: 'https://x.test/' } }).getBaseURL()).toBe('https://x.test/');
    });
});
