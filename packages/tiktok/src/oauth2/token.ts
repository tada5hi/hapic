/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type {
    TokenAuthorizationCodeGrantParameters,
    TokenBaseOptions,
    TokenExtensionParameters,
    TokenGrantParameters,
    TokenRefreshTokenGrantParameters,
    TokenRevokeParameters,
} from '@hapic/oauth2';
import { TokenAPI } from '@hapic/oauth2';
import type {
    RequestOptions,
    Response,
    ResponseData,
    ResponseType,
} from 'hapic';
import { isObject } from 'hapic';
import type { TiktokTokenAnswer } from './types';
import { resolveClientKey } from './utils';

export class TiktokTokenAPI extends TokenAPI {
    override async createWithAuthorizationCode<
        EXTENSION extends TokenExtensionParameters = Record<never, never>,
    >(
        parameters: Omit<TokenAuthorizationCodeGrantParameters, 'grant_type'> & EXTENSION,
        options: TokenBaseOptions = {},
    ): Promise<TiktokTokenAnswer> {
        const token = await super.createWithAuthorizationCode<EXTENSION>(parameters, options);

        return token as TiktokTokenAnswer;
    }

    override async createWithRefreshToken<
        EXTENSION extends TokenExtensionParameters = Record<never, never>,
    >(
        parameters: Omit<TokenRefreshTokenGrantParameters, 'grant_type'> & EXTENSION,
        options?: TokenBaseOptions,
    ): Promise<TiktokTokenAnswer> {
        const token = await super.createWithRefreshToken<EXTENSION>(parameters, options);

        return token as TiktokTokenAnswer;
    }

    /**
     * Revoke a token with `client_key` and `client_secret` (from the options
     * unless given).
     *
     * @throws Error
     * @param parameters
     * @param options
     */
    override async revoke<
        EXTENSION extends TokenExtensionParameters = Record<never, never>,
    >(
        parameters: TokenRevokeParameters & EXTENSION = {} as TokenRevokeParameters & EXTENSION,
        options: TokenBaseOptions = {},
    ) {
        return super.revoke(this.extendClientKey({ ...parameters }), options);
    }

    /**
     * Complete a grant: the redirect URI of the options for a code exchange
     * and the client credentials as `client_key` and `client_secret`.
     * Unlike the base, no scope is added (TikTok refuses one on a refresh).
     *
     * @throws TiktokError
     * @param parameters
     */
    override extendCreateParameters(parameters: TokenGrantParameters): TokenGrantParameters {
        if (
            parameters.grant_type === 'authorization_code' &&
            !parameters.redirect_uri &&
            this.options.redirectUri
        ) {
            parameters.redirect_uri = this.options.redirectUri;
        }

        this.extendClientKey(parameters);

        return parameters;
    }

    // -----------------------------------------------------------------------------------

    /**
     * Send a request through BaseAPI.call (any status outside 200 to 299
     * throws) and throw for a 2xx answer carrying an error (TikTok reports
     * OAuth errors with HTTP 200) and for a token answer without an access token.
     *
     * @param options
     */
    protected override async call<
        T = any,
        RT extends `${ResponseType}` = `${ResponseType.JSON}`,
    >(options: RequestOptions<RT>): Promise<Response<ResponseData<RT, T>>> {
        const response = await super.call<T, RT>(options);

        const data = response.data as unknown;

        const failed = (isObject(data) && typeof data.error === 'string') ||
            (isObject(data) && isObject(data.error) && data.error.code !== 'ok') ||
            (
                options.url === this.options.tokenEndpoint &&
                (!isObject(data) || typeof data.access_token !== 'string')
            );

        if (failed) {
            throw this.createError(options, response);
        }

        return response;
    }

    /**
     * Move a client id to `client_key` (the options' clientId when none is
     * given) and add the options' client secret when none is given.
     * Mutates and returns the parameters.
     *
     * @throws TiktokError
     * @param parameters
     */
    protected extendClientKey<T extends Record<string, any>>(parameters: T): T {
        const output = parameters as Record<string, any>;

        output.client_key = resolveClientKey(output.client_key, output.client_id, this.options.clientId);
        delete output.client_id;

        if (!output.client_secret && this.options.clientSecret) {
            output.client_secret = this.options.clientSecret;
        }

        return parameters;
    }
}
