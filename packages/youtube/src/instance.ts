/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { createClientRegistry } from 'hapic';
import type { ConfigInput } from './config';
import { YOUTUBE_CLIENT_INSTANCE, YoutubeClient } from './module';

export const {
    hasClient,
    setClient,
    useClient,
    unsetClient,
    createClient,
    isClient,
} = createClientRegistry<YoutubeClient, ConfigInput>({
    create: (input) => new YoutubeClient(input),
    id: YOUTUBE_CLIENT_INSTANCE,
});
