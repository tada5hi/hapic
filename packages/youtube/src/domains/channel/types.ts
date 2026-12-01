/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { ListQueryBase } from '../types';

export type Channel = {
    id: string,
    snippet?: {
        title?: string,
        description?: string,
        customUrl?: string,
        publishedAt?: string,
    },
    contentDetails?: {
        relatedPlaylists?: {
            uploads?: string,
        },
    },
};

export type ChannelListQuery = ListQueryBase & {
    id?: string | string[],
    mine?: boolean,
};
