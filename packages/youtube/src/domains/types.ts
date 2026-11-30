/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { RequestBaseOptions, BaseAPIContext as SharedBaseAPIContext } from 'hapic';
import type { Options } from '../config';

export type BaseAPIContext = SharedBaseAPIContext<Options>;

export type RequestCallOptions = Pick<RequestBaseOptions, 'signal' | 'timeout'>;

export type ListResponse<T> = {
    kind: string,
    etag: string,
    nextPageToken?: string,
    prevPageToken?: string,
    pageInfo?: {
        totalResults: number,
        resultsPerPage: number,
    },
    items: T[],
};

export type ListQueryBase = {
    /**
     * The resource parts to return; arrays are sent comma-joined.
     */
    part: string | string[],
    maxResults?: number,
    pageToken?: string,
};
