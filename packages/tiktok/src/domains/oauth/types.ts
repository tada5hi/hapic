/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { ClientOptionsInput } from 'hapic';
import type { OAuthOptions } from '../../config';
import type { BaseAPIContext } from '../types';

export type TiktokToken = {
    access_token: string,
    expires_in: number,
    refresh_token: string,
    refresh_expires_in: number,
    open_id: string,
    /**
     * Comma-separated scopes.
     */
    scope: string,
    token_type: string,
};

/**
 * The fields of a TikTok token answer beyond the ones of `TokenGrantResponse`.
 */
export type TiktokTokenAnswer = Pick<TiktokToken, 'refresh_expires_in' | 'open_id'>;

export type AuthorizeURLParameters = {
    state?: string,
    scope?: string | string[],
    redirect_uri?: string,
    disable_auto_auth?: 0 | 1,
    code_challenge?: string,
    code_challenge_method?: 'S256',
};

export type AuthorizationCodeParameters = {
    code: string,
    redirect_uri?: string,
    code_verifier?: string,
};

export type OAuthAPIContext = BaseAPIContext & {
    /**
     * The resolved request options of the client, without baseURL and headers.
     */
    request?: ClientOptionsInput,
    oauth?: OAuthOptions,
};
