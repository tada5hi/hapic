/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { Options } from '../../src';
import { YoutubeClient } from '../../src';

describe('src/options', () => {
    it('should share the passed options object with the client and all domains', () => {
        const options: Options = {};
        const client = new YoutubeClient({ options });

        expect(client.options).toBe(options);

        client.channel.setOption('apiKey', 'k');
        expect(options.apiKey).toBe('k');
    });

    it('should create an options object when none is passed', () => {
        const client = new YoutubeClient();

        client.playlistItem.setOption('apiKey', 'k');
        expect(client.options.apiKey).toBe('k');
    });
});
