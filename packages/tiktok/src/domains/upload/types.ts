/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { RequestBaseOptions } from 'hapic';
import type { RequestCallOptions } from '../types';

export type UploadCallOptions = RequestCallOptions & Pick<RequestBaseOptions, 'onUploadProgress'>;

export type ChunkInput = {
    /**
     * First byte of the chunk.
     */
    start: number,
    /**
     * Last byte of the chunk (inclusive).
     */
    end: number,
    /**
     * Size of the whole video.
     */
    total: number,
    contentType: string,
};

export type ChunkResult = {
    /**
     * True once TikTok has received all chunks (201).
     */
    complete: boolean,
};
