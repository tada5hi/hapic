/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

export type InstagramUser = {
    id?: string,
    user_id?: string,
    username?: string,
    [key: string]: unknown,
};

export type UserQuery = {
    /**
     * Default: user_id, username.
     */
    fields?: string[],
};

export type PublishingLimit = {
    quota_usage: number,
    config?: {
        quota_total: number,
        quota_duration: number,
    },
};

export type PublishingLimitQuery = {
    /**
     * Unix timestamp in seconds, within the last 24 hours.
     */
    since?: number,
};
