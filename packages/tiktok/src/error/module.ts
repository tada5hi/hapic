/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { ErrorInput } from 'hapic';
import { HapicError, markInstanceof, matchesInstanceof } from 'hapic';

export const TIKTOK_ERROR_INSTANCE = Symbol.for('@hapic/tiktok/TiktokError');

export class TiktokError extends HapicError {
    constructor(input: ErrorInput = {}) {
        super(input);

        markInstanceof(this, TIKTOK_ERROR_INSTANCE);
    }
}

export function isTiktokError(input: unknown): input is TiktokError {
    return matchesInstanceof(input, TIKTOK_ERROR_INSTANCE);
}
