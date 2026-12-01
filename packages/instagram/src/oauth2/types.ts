/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { TokenGrantResponse } from '@hapic/oauth2';

/**
 * The answer of the code exchange, unwrapped from its `data` array.
 */
export type InstagramTokenAnswer = TokenGrantResponse & {
    /**
     * A string, or a JSON number (which loses digits above 2^53) in older answers.
     */
    user_id: string | number,
    /**
     * Comma-separated permissions.
     */
    permissions?: string,
};
