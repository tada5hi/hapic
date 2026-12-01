/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

export type ChunkPlan = {
    video_size: number,
    chunk_size: number,
    total_chunk_count: number,
    /**
     * Inclusive byte ranges.
     */
    chunks: { start: number, end: number }[],
};
