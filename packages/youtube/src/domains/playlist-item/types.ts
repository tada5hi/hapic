/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { ListQueryBase } from '../types';

export type PlaylistItem = {
    id: string,
    snippet?: {
        publishedAt: string,
        title: string,
        resourceId?: {
            videoId?: string,
        },
    },
    contentDetails?: {
        videoId: string,
        videoPublishedAt?: string,
    },
};

export type PlaylistItemListQuery = ListQueryBase & {
    playlistId: string,
};
