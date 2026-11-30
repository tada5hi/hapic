/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { MethodName } from 'hapic';
import { redactClientError } from '../../utils';
import { BaseAPI } from '../base';
import type { RequestCallOptions } from '../types';
import type {
    LongLivedToken,
    LongLivedTokenExchangeInput,
    LongLivedTokenRefreshInput,
} from './types';

/**
 * Both calls carry the token (and the secret) in the query, so they go out
 * without the token hook and with their errors reduced to the URL without query.
 * The client is the inner OAuth2 client, whose base URL is the one of the Graph API.
 */
export class LongLivedTokenAPI extends BaseAPI {
    /**
     * Exchange a short-lived token for a long-lived one (GET access_token).
     *
     * @throws Error
     * @param input
     * @param options
     */
    async exchange(
        input: LongLivedTokenExchangeInput,
        options: RequestCallOptions = {},
    ): Promise<LongLivedToken> {
        const response = await this.call<LongLivedToken>({
            ...options,
            method: MethodName.GET,
            url: 'access_token',
            params: {
                grant_type: 'ig_exchange_token',
                client_secret: input.client_secret,
                access_token: input.access_token,
            },
            errorTransform: redactClientError,
        });

        return response.data as LongLivedToken;
    }

    /**
     * Refresh a long-lived token (GET refresh_access_token).
     *
     * @throws Error
     * @param input
     * @param options
     */
    async refresh(
        input: LongLivedTokenRefreshInput,
        options: RequestCallOptions = {},
    ): Promise<LongLivedToken> {
        const response = await this.call<LongLivedToken>({
            ...options,
            method: MethodName.GET,
            url: 'refresh_access_token',
            params: {
                grant_type: 'ig_refresh_token',
                access_token: input.access_token,
            },
            errorTransform: redactClientError,
        });

        return response.data as LongLivedToken;
    }
}
