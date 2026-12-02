/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { IClient, RequestBaseOptions } from 'hapic';
import {
    MethodName,
    createClient,
    isClient,
    redactClientError,
} from 'hapic';
import { buildRequestOptions } from '../../utils';
import { BaseAPI } from '../base';
import type {
    LongLivedToken,
    LongLivedTokenCallOptions,
    LongLivedTokenExchangeInput,
    LongLivedTokenRefreshInput,
} from './types';

/**
 * Both calls carry the token (and the secret) in the query, so they go out
 * through a client of their own on the Graph API (no token hook) and with
 * their errors reduced to the URL without query. Any status outside 200 to
 * 299, a redirect included, throws.
 */
export class LongLivedTokenAPI extends BaseAPI {
    /**
     * Use the given client as it is, or build a dedicated one from request
     * options with the package's request defaults but without the token hook.
     *
     * @param input
     */
    override setClient(input?: IClient | RequestBaseOptions) {
        this.client = isClient(input) ?
            input :
            createClient(buildRequestOptions(input));
    }

    /**
     * Exchange a short-lived token for a long-lived one (GET access_token).
     *
     * @throws Error
     * @param input
     * @param options
     */
    async exchange(
        input: LongLivedTokenExchangeInput,
        options: LongLivedTokenCallOptions = {},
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
        options: LongLivedTokenCallOptions = {},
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
