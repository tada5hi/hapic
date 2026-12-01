/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { ListQueryBase } from '../types';

export type Video = {
    id: string,
    snippet?: {
        publishedAt: string,
        title: string,
        description?: string,
        tags?: string[],
        categoryId?: string,
        liveBroadcastContent?: 'live' | 'upcoming' | 'none',
    },
    contentDetails?: {
        duration: string,
    },
    statistics?: {
        viewCount?: string,
    },
    status?: {
        uploadStatus?: string,
        privacyStatus?: string,
    },
};

export type VideoListQuery = ListQueryBase & {
    id: string | string[],
};
