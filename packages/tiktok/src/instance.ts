/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { createClientRegistry } from 'hapic';
import type { ConfigInput } from './config';
import { TIKTOK_CLIENT_INSTANCE, TiktokClient } from './module';

export const {
    hasClient,
    setClient,
    useClient,
    unsetClient,
    createClient,
    isClient,
} = createClientRegistry<TiktokClient, ConfigInput>({
    create: (input) => new TiktokClient(input),
    id: TIKTOK_CLIENT_INSTANCE,
});
