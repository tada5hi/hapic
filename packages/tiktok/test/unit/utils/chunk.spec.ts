/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { TiktokErrorCode, chunkPlan, isTiktokError } from '../../../src';

function codeOf(fn: () => unknown) {
    try {
        fn();
    } catch (e) {
        expect(isTiktokError(e)).toBe(true);

        return (e as { code: string }).code;
    }

    return undefined;
}

describe('src/utils/chunk', () => {
    it('plans a small file as one chunk', () => {
        expect(chunkPlan(3_000_000)).toEqual({
            video_size: 3_000_000,
            chunk_size: 3_000_000,
            total_chunk_count: 1,
            chunks: [{ start: 0, end: 2_999_999 }],
        });
    });

    it('plans a file up to 64 MB as one chunk', () => {
        const plan = chunkPlan(64_000_000);

        expect(plan.total_chunk_count).toBe(1);
        expect(plan.chunk_size).toBe(64_000_000);
    });

    it('lets the last chunk absorb the remainder', () => {
        const plan = chunkPlan(70_000_123);

        expect(plan.chunk_size).toBe(10_000_000);
        expect(plan.total_chunk_count).toBe(7);
        expect(plan.chunks).toHaveLength(7);
        expect(plan.chunks[0]).toEqual({ start: 0, end: 9_999_999 });
        expect(plan.chunks.at(-1)).toEqual({ start: 60_000_000, end: 70_000_122 });
    });

    it('treats a file below the chunk size as one chunk of its size', () => {
        const plan = chunkPlan(6_000_000, 10_000_000);

        expect(plan.chunk_size).toBe(6_000_000);
        expect(plan.total_chunk_count).toBe(1);
    });

    it('refuses a chunk size out of range', () => {
        expect(codeOf(() => chunkPlan(100_000_000, 1_000_000))).toBe(TiktokErrorCode.CHUNK_PLAN_INVALID);
        expect(codeOf(() => chunkPlan(200_000_000, 64_000_001))).toBe(TiktokErrorCode.CHUNK_PLAN_INVALID);
        expect(chunkPlan(100_000_000, 5_242_880).chunk_size).toBe(5_242_880);
        expect(chunkPlan(200_000_000, 64_000_000).chunk_size).toBe(64_000_000);
    });

    it('refuses more than 1000 chunks', () => {
        expect(codeOf(() => chunkPlan(10_010_000_000))).toBe(TiktokErrorCode.CHUNK_PLAN_INVALID);
    });

    it('refuses one chunk for a video above 64 MB', () => {
        expect(codeOf(() => chunkPlan(70_000_000, 64_000_000))).toBe(TiktokErrorCode.CHUNK_PLAN_INVALID);
        expect(chunkPlan(70_000_000, 35_000_000).total_chunk_count).toBe(2);
        expect(chunkPlan(64_000_000, 64_000_000).total_chunk_count).toBe(1);
    });

    it('keeps the last chunk below 128 MB', () => {
        const plan = chunkPlan(191_999_999, 64_000_000);

        expect(plan.total_chunk_count).toBe(2);
        expect(plan.chunks.at(-1)).toEqual({ start: 64_000_000, end: 191_999_998 });
    });

    it('refuses a size that is not a positive integer', () => {
        expect(codeOf(() => chunkPlan(0))).toBe(TiktokErrorCode.CHUNK_PLAN_INVALID);
        expect(codeOf(() => chunkPlan(-5))).toBe(TiktokErrorCode.CHUNK_PLAN_INVALID);
        expect(codeOf(() => chunkPlan(1.5))).toBe(TiktokErrorCode.CHUNK_PLAN_INVALID);
        expect(codeOf(() => chunkPlan(NaN))).toBe(TiktokErrorCode.CHUNK_PLAN_INVALID);
        expect(codeOf(() => chunkPlan(Number.MAX_SAFE_INTEGER + 2))).toBe(TiktokErrorCode.CHUNK_PLAN_INVALID);
    });
});
