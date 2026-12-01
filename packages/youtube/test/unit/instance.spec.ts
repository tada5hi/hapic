/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import {
    YOUTUBE_API_URL,
    YoutubeClient,
    createClient,
    isClient,
} from '../../src';

describe('src/instance', () => {
    it('should guard its own instances', () => {
        expect(isClient(createClient())).toBe(true);
        expect(isClient({})).toBe(false);
    });

    it('should default the base URL without mutating the provided config', () => {
        const input = {};

        expect(new YoutubeClient(input).getBaseURL()).toBe(YOUTUBE_API_URL);
        expect(input).toEqual({});
    });
});
