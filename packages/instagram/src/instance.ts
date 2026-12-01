/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { createClientRegistry } from 'hapic';
import type { ConfigInput } from './config';
import { INSTAGRAM_CLIENT_INSTANCE, InstagramClient } from './module';

export const {
    hasClient,
    setClient,
    useClient,
    unsetClient,
    createClient,
    isClient,
} = createClientRegistry<InstagramClient, ConfigInput>({
    create: (input) => new InstagramClient(input),
    id: INSTAGRAM_CLIENT_INSTANCE,
});
