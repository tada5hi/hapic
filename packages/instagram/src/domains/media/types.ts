/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

export type Media = {
    id: string,
    caption?: string,
    timestamp?: string,
    permalink?: string,
    media_type?: string,
    [key: string]: unknown,
};

export type MediaQuery = {
    /**
     * Default: id, permalink.
     */
    fields?: string[],
};

export type MediaListQuery = {
    fields?: string[],
    limit?: number,
    after?: string,
    before?: string,
    /**
     * Unix timestamp in seconds.
     */
    since?: number,
    /**
     * Unix timestamp in seconds.
     */
    until?: number,
};

export type MediaListResponse = {
    data: Media[],
    paging?: {
        cursors?: {
            before?: string,
            after?: string,
        },
        next?: string,
        previous?: string,
    },
};
