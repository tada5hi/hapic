/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { MethodName } from 'hapic';
import { InstagramError, InstagramErrorCode } from '../../error';
import { BaseAPI } from '../base';
import type { RequestCallOptions } from '../types';
import type {
    InstagramUser,
    PublishingLimit,
    PublishingLimitQuery,
    UserQuery,
} from './types';

export class UserAPI extends BaseAPI {
    /**
     * Read the user of the token (GET me).
     *
     * @throws Error
     * @param query
     * @param options
     */
    async getMe(
        query: UserQuery = {},
        options: RequestCallOptions = {},
    ): Promise<InstagramUser> {
        const { fields = ['user_id', 'username'] } = query;

        const response = await this.call<InstagramUser>({
            ...this.withCallOptions(options),
            method: MethodName.GET,
            url: this.path('me'),
            params: { fields: fields.join(',') },
        });

        return response.data as InstagramUser;
    }

    /**
     * Read the content publishing quota (GET <user>/content_publishing_limit).
     *
     * @throws Error
     * @param userId
     * @param query
     * @param options
     */
    async getPublishingLimit(
        userId: string,
        query: PublishingLimitQuery = {},
        options: RequestCallOptions = {},
    ): Promise<PublishingLimit> {
        const response = await this.call<{ data?: PublishingLimit[] }>({
            ...this.withCallOptions(options),
            method: MethodName.GET,
            url: this.path(userId, 'content_publishing_limit'),
            params: {
                fields: 'quota_usage,config',
                ...(typeof query.since !== 'undefined' ? { since: query.since } : {}),
            },
        });

        const limit = response.data?.data?.[0];

        if (!limit) {
            throw new InstagramError({
                code: InstagramErrorCode.PUBLISHING_LIMIT_MISSING,
                message: 'The content publishing limit answer holds no entry.',
            });
        }

        return limit;
    }
}
