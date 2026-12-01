/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { ErrorInput } from 'hapic';
import { HapicError, markInstanceof, matchesInstanceof } from 'hapic';

export const YOUTUBE_ERROR_INSTANCE = Symbol.for('@hapic/youtube/YoutubeError');

export class YoutubeError extends HapicError {
    constructor(input: ErrorInput = {}) {
        super(input);

        markInstanceof(this, YOUTUBE_ERROR_INSTANCE);
    }
}

export function isYoutubeError(input: unknown): input is YoutubeError {
    return matchesInstanceof(input, YOUTUBE_ERROR_INSTANCE);
}
