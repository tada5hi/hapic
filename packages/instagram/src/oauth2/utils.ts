/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { isObject } from 'hapic';

/**
 * Unwrap the code exchange answer `{ data: [{ access_token, ... }] }`
 * to its first entry; any other answer (e.g. the older unwrapped one) is returned as is.
 *
 * @param data
 */
export function unwrapTokenAnswer(data: unknown): unknown {
    if (isObject(data) && Array.isArray(data.data) && data.data.length > 0) {
        return data.data[0];
    }

    return data;
}
