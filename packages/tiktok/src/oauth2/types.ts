/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { TokenGrantResponse } from '@hapic/oauth2';

/**
 * The answer of a code exchange or a refresh.
 */
export type TiktokTokenAnswer = TokenGrantResponse & {
    refresh_token: string,
    /**
     * Seconds until the refresh token expires.
     */
    refresh_expires_in: number,
    /**
     * The user's id within the app.
     */
    open_id: string,
    /**
     * Comma-separated scopes.
     */
    scope: string,
};
