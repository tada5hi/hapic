/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { RequestBaseOptions } from 'hapic';

/**
 * The options of a long-lived token call: it carries its token in the query,
 * so it takes no bearer token.
 */
export type LongLivedTokenCallOptions = Pick<RequestBaseOptions, 'signal' | 'timeout'>;

export type LongLivedToken = {
    access_token: string,
    token_type: string,
    expires_in: number,
};

export type LongLivedTokenExchangeInput = {
    /**
     * The short-lived token of the code exchange.
     */
    access_token: string,
    client_secret: string,
};

export type LongLivedTokenRefreshInput = {
    access_token: string,
};
