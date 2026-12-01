/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { ErrorInput } from 'hapic';
import { HapicError, markInstanceof, matchesInstanceof } from 'hapic';

export const INSTAGRAM_ERROR_INSTANCE = Symbol.for('@hapic/instagram/InstagramError');

export class InstagramError extends HapicError {
    constructor(input: ErrorInput = {}) {
        super(input);

        markInstanceof(this, INSTAGRAM_ERROR_INSTANCE);
    }
}

export function isInstagramError(input: unknown): input is InstagramError {
    return matchesInstanceof(input, INSTAGRAM_ERROR_INSTANCE);
}
