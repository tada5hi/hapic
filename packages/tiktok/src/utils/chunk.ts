/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { TiktokError, TiktokErrorCode } from '../error';
import type { ChunkPlan } from './types';

const MIN_CHUNK_SIZE = 5_242_880;
const MAX_CHUNK_SIZE = 64_000_000;
const DEFAULT_CHUNK_SIZE = 10_000_000;
const MAX_CHUNK_COUNT = 1000;

function invalid(message: string): TiktokError {
    return new TiktokError({
        message,
        code: TiktokErrorCode.CHUNK_PLAN_INVALID,
    });
}

/**
 * Split a video of `videoSize` bytes into the chunks TikTok accepts:
 * the last chunk absorbs the remainder.
 *
 * @throws TiktokError
 * @param videoSize
 * @param chunkSize
 */
export function chunkPlan(videoSize: number, chunkSize?: number): ChunkPlan {
    if (!Number.isSafeInteger(videoSize) || videoSize <= 0) {
        throw invalid('The video size must be a positive integer.');
    }

    let size: number;

    if (typeof chunkSize === 'undefined') {
        size = videoSize <= MAX_CHUNK_SIZE ? videoSize : DEFAULT_CHUNK_SIZE;
    } else {
        if (
            !Number.isSafeInteger(chunkSize) ||
            chunkSize < MIN_CHUNK_SIZE ||
            chunkSize > MAX_CHUNK_SIZE
        ) {
            throw invalid('The chunk size must lie within 5242880 and 64000000 bytes.');
        }

        size = videoSize < chunkSize ? videoSize : chunkSize;
    }

    const count = Math.floor(videoSize / size);

    if (count < 1 || count > MAX_CHUNK_COUNT) {
        throw invalid('The chunk count must lie within 1 and 1000.');
    }

    if (count === 1 && videoSize > MAX_CHUNK_SIZE) {
        throw invalid('A video above 64000000 bytes must be sent in two chunks at least.');
    }

    // the 64,000,000 byte cap on the chunk size keeps the last chunk under 128,000,000 bytes

    const chunks: ChunkPlan['chunks'] = [];

    for (let i = 0; i < count; i++) {
        const start = i * size;

        chunks.push({ start, end: i === count - 1 ? videoSize - 1 : start + size - 1 });
    }

    return {
        video_size: videoSize,
        chunk_size: size,
        total_chunk_count: count,
        chunks,
    };
}
