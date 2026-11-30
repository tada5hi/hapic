/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

/**
 * The fields of the code exchange answer beyond the ones of `TokenGrantResponse`,
 * to pass as the RESULT type argument of `oauth2.token.createWithAuthorizationCode`.
 */
export type InstagramTokenAnswer = {
    /**
     * A string, or a JSON number (which loses digits above 2^53) in older answers.
     */
    user_id: string | number,
    /**
     * Comma-separated permissions.
     */
    permissions: string,
};
