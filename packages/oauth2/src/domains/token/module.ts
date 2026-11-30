/*
 * Copyright (c) 2022.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { RequestBaseOptions, RequestTransformer } from 'hapic';
import { isHttpResponseError, isObject } from 'hapic';
import type { JwtPayload } from '../../types';

import { BaseAPI } from '../base';
import type {
    ClientAuthenticationParameters,
    TokenAuthorizationCodeGrantParameters,
    TokenBaseOptions,
    TokenClientCredentialsGrantParameters,
    TokenDeviceCodeGrantParameters,
    TokenDeviceCodeParameters,
    TokenDeviceCodePollParameters,
    TokenExtensionParameters,
    TokenGrantParameters,
    TokenGrantResponse,
    TokenIntrospectParameters,
    TokenPasswordGrantParameters,
    TokenRefreshTokenGrantParameters,
    TokenRevokeParameters,
    TokenRobotCredentialsGrantParameters,
    TokenTokenExchangeGrantParameters,
    TokenTokenExchangeParameters,
} from './types';
import {
    buildRequestOptionsForTokenAPIRequest,
    buildRequestTransformersForTokenAPIRequest,
    buildURLSearchParamsForTokenAPIRequest,
    extendClientAuthenticationParameters,
} from './utils';
import { wait } from './utils/wait';

/**
 * Default polling interval in seconds (RFC 8628 3.2).
 */
const DEVICE_CODE_POLL_INTERVAL = 5;

/**
 * Seconds added to the polling interval on a slow_down error (RFC 8628 3.5).
 */
const DEVICE_CODE_POLL_SLOW_DOWN = 5;

export class TokenAPI extends BaseAPI {
    async createWithRefreshToken<
        EXTENSION extends TokenExtensionParameters = Record<never, never>,
        RESULT extends Record<string, unknown> = Record<never, never>,
    >(
        parameters: Omit<TokenRefreshTokenGrantParameters, 'grant_type'> & EXTENSION,
        options?: TokenBaseOptions,
    ): Promise<TokenGrantResponse & Partial<RESULT>> {
        return this.create<RESULT>({
            grant_type: 'refresh_token',
            ...parameters,
        }, options);
    }

    async createWithClientCredentials<
        RESULT extends Record<string, unknown> = Record<never, never>,
    >(
        parameters: Omit<TokenClientCredentialsGrantParameters, 'grant_type'> = {},
        options: TokenBaseOptions = {},
    ): Promise<TokenGrantResponse & Partial<RESULT>> {
        return this.create<RESULT>({
            grant_type: 'client_credentials',
            ...parameters,
        }, options);
    }

    async createWithPassword<
        RESULT extends Record<string, unknown> = Record<never, never>,
    >(
        parameters: Omit<TokenPasswordGrantParameters, 'grant_type'>,
        options: TokenBaseOptions = {},
    ): Promise<TokenGrantResponse & Partial<RESULT>> {
        return this.create<RESULT>({
            grant_type: 'password',
            ...parameters,
        }, options);
    }

    async createWithAuthorizationCode<
        EXTENSION extends TokenExtensionParameters = Record<never, never>,
        RESULT extends Record<string, unknown> = Record<never, never>,
    >(
        parameters: Omit<TokenAuthorizationCodeGrantParameters, 'grant_type'> & EXTENSION,
        options: TokenBaseOptions = {},
    ): Promise<TokenGrantResponse & Partial<RESULT>> {
        return this.create<RESULT>({
            grant_type: 'authorization_code',
            ...parameters,
        }, options);
    }

    async createWithRobotCredentials<
        RESULT extends Record<string, unknown> = Record<never, never>,
    >(
        parameters: Omit<TokenRobotCredentialsGrantParameters, 'grant_type'>,
        options: TokenBaseOptions = {},
    ): Promise<TokenGrantResponse & Partial<RESULT>> {
        return this.create<RESULT>({
            grant_type: 'robot_credentials',
            ...parameters,
        }, options);
    }

    async createWithDeviceCode<
        EXTENSION extends TokenExtensionParameters = Record<never, never>,
        RESULT extends Record<string, unknown> = Record<never, never>,
    >(
        parameters: TokenDeviceCodeParameters<EXTENSION>,
        options: TokenBaseOptions = {},
    ): Promise<TokenGrantResponse & Partial<RESULT>> {
        // an EXTENSION key may narrow device_code (always to a subtype),
        // which TypeScript cannot relate for a generic EXTENSION
        return this.create<RESULT>({
            ...parameters,
            grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
        } as unknown as TokenDeviceCodeGrantParameters, options);
    }

    /**
     * Exchange a token for another one (RFC 8693).
     *
     * Parameters beyond RFC 8693 (e.g. Authup's `cap`) are typed by
     * EXTENSION, which is inferred from the object passed.
     * The scope of the client options is not applied.
     *
     * @param parameters
     * @param options
     */
    async createWithTokenExchange<
        EXTENSION extends TokenExtensionParameters = Record<never, never>,
        RESULT extends Record<string, unknown> = Record<never, never>,
    >(
        parameters: TokenTokenExchangeParameters<EXTENSION>,
        options: TokenBaseOptions = {},
    ): Promise<TokenGrantResponse & Partial<RESULT>> {
        // an EXTENSION key may narrow a specified parameter (always to a
        // subtype), which TypeScript cannot relate for a generic EXTENSION
        return this.create<RESULT>({
            ...parameters,
            grant_type: 'urn:ietf:params:oauth:grant-type:token-exchange',
        } as TokenTokenExchangeGrantParameters, options);
    }

    /**
     * Poll the token endpoint with a device code until the user
     * completed the device authorization (RFC 8628 3.4, 3.5).
     *
     * Every parameter is sent except the poll controls (`interval`,
     * `expires_in`) and the fields only shown to the user, so a device
     * authorization response can be spread in together with extension
     * parameters (e.g. Authup's `realm_name`).
     *
     * Waits `interval` seconds (default 5) before each request. An
     * `authorization_pending` error continues polling, `slow_down` adds
     * 5 seconds to the interval; any other error is thrown. With `expires_in`,
     * the last of these errors is thrown once the next wait would end after
     * the deadline, so a rejection with `authorization_pending` or `slow_down`
     * always means the deadline passed. Aborting `options.signal` rejects with
     * its reason.
     *
     * @throws Error
     * @param parameters
     * @param options
     */
    async pollWithDeviceCode<
        EXTENSION extends TokenExtensionParameters = Record<never, never>,
        RESULT extends Record<string, unknown> = Record<never, never>,
    >(
        parameters: TokenDeviceCodePollParameters<EXTENSION>,
        options: TokenBaseOptions = {},
    ): Promise<TokenGrantResponse & Partial<RESULT>> {
        const startedAt = Date.now();
        const deadline = typeof parameters.expires_in === 'number' ?
            startedAt + (parameters.expires_in * 1000) :
            undefined;

        let interval = typeof parameters.interval === 'number' && parameters.interval > 0 ?
            parameters.interval :
            DEVICE_CODE_POLL_INTERVAL;

        let lastError : unknown;

        while (true) {
            if (
                typeof lastError !== 'undefined' &&
                typeof deadline !== 'undefined' &&
                Date.now() + (interval * 1000) > deadline
            ) {
                throw lastError;
            }

            await wait(interval * 1000, options.signal);

            try {
                return await this.createWithDeviceCode<EXTENSION, RESULT>(
                    this.pickDeviceCodeGrantParameters(parameters),
                    { ...options },
                );
            } catch (e) {
                const code = isHttpResponseError(e) ?
                    e.response?.data?.error :
                    undefined;

                if (code === 'slow_down') {
                    interval += DEVICE_CODE_POLL_SLOW_DOWN;
                } else if (code !== 'authorization_pending') {
                    throw e;
                }

                lastError = e;
            }
        }
    }

    // ------------------------------------------------------------------

    /**
     * Request a token with the given grant.
     *
     * Fields of the answer beyond the specification (e.g. TikTok's `open_id`,
     * Instagram's `user_id`) are kept as they are; RESULT types them, each
     * optional, as the server decides what it sends. The specified fields are
     * kept only with a valid type (`scope` only as a string).
     *
     * @throws Error
     * @param parameters
     * @param options
     */
    async create<
        RESULT extends Record<string, unknown> = Record<never, never>,
    >(
        parameters: TokenGrantParameters,
        options: TokenBaseOptions = {},
    ): Promise<TokenGrantResponse & Partial<RESULT>> {
        this.extendCreateParameters(parameters);

        const urlSearchParams = this.buildURLSearchParams(parameters);

        const { data } = await this.client.post(
            (this.options.tokenEndpoint || '/token'),
            urlSearchParams,
            this.buildRequestOptions(parameters, options),
        );

        const tokenResponse: TokenGrantResponse & Record<string, unknown> = {
            ...(isObject(data) ? data : {}),
            access_token: data.access_token,
            expires_in: data.expires_in,
            token_type: data.token_type || 'Bearer',
        };

        // The spread keeps extra fields; the typed ones below are kept only when valid.
        delete tokenResponse.refresh_token;
        delete tokenResponse.refresh_token_expires_in;
        delete tokenResponse.id_token;
        delete tokenResponse.mac_key;
        delete tokenResponse.mac_algorithm;
        delete tokenResponse.issued_token_type;
        delete tokenResponse.scope;

        if (typeof data.refresh_token === 'string' && data.refresh_token.length > 0) {
            tokenResponse.refresh_token = data.refresh_token;
        }

        if (typeof data.refresh_token_expires_in === 'number') {
            tokenResponse.refresh_token_expires_in = data.refresh_token_expires_in;
        }

        if (typeof data.id_token === 'string') {
            tokenResponse.id_token = data.id_token;
        }

        if (typeof data.mac_key === 'string') {
            tokenResponse.mac_key = data.mac_key;
        }

        if (typeof data.mac_algorithm === 'string') {
            tokenResponse.mac_algorithm = data.mac_algorithm;
        }

        if (typeof data.issued_token_type === 'string') {
            tokenResponse.issued_token_type = data.issued_token_type;
        }

        if (typeof data.scope === 'string') {
            tokenResponse.scope = data.scope;
        }

        return tokenResponse as TokenGrantResponse & Partial<RESULT>;
    }

    async revoke<
        EXTENSION extends TokenExtensionParameters = Record<never, never>,
    >(
        parameters: TokenRevokeParameters & EXTENSION = {} as TokenRevokeParameters & EXTENSION,
        options: TokenBaseOptions = {},
    ) {
        const urlSearchParams = this.buildURLSearchParams(parameters);

        return this.client.post(
            (this.options.revocationEndpoint || '/token/revoke'),
            urlSearchParams,
            this.buildRequestOptions(parameters, options),
        );
    }

    async introspect<T extends JwtPayload>(
        parameters: TokenIntrospectParameters = {},
        options: TokenBaseOptions = {},
    ): Promise<T> {
        const urlSearchParams = this.buildURLSearchParams(parameters);

        const { data } = await this.client.post(
            this.options.introspectionEndpoint || '/token/introspect',
            urlSearchParams,
            this.buildRequestOptions(parameters, options),
        );

        return data;
    }

    protected buildRequestOptions(
        parameters: ClientAuthenticationParameters,
        options: TokenBaseOptions = {},
    ) : RequestBaseOptions {
        return buildRequestOptionsForTokenAPIRequest(
            this.buildRequestTransformers(parameters, options),
            options,
        );
    }

    protected buildRequestTransformers(
        parameters: ClientAuthenticationParameters,
        options: TokenBaseOptions = {},
    ) : RequestTransformer[] {
        return buildRequestTransformersForTokenAPIRequest(
            this.client,
            this.options,
            parameters,
            options,
        );
    }

    /**
     * The device access token request of a poll: every parameter except the
     * poll controls and the fields only shown to the user. A fresh object per
     * request, as create() and the transformers mutate it.
     */
    protected pickDeviceCodeGrantParameters<
        EXTENSION extends TokenExtensionParameters,
    >(
        parameters: TokenDeviceCodePollParameters<EXTENSION>,
    ) : TokenDeviceCodeParameters<EXTENSION> {
        const {
            interval,
            expires_in,
            user_code,
            verification_uri,
            verification_uri_complete,
            ...output
        } = parameters;

        return output as TokenDeviceCodeParameters<EXTENSION>;
    }

    // ------------------------------------------------------------------

    extendCreateParameters(parameters: TokenGrantParameters): TokenGrantParameters {
        if (
            parameters.grant_type !== 'authorization_code' &&
            parameters.grant_type !== 'robot_credentials' &&
            parameters.grant_type !== 'urn:ietf:params:oauth:grant-type:device_code' &&
            parameters.grant_type !== 'urn:ietf:params:oauth:grant-type:token-exchange'
        ) {
            if (!parameters.scope && this.options.scope) {
                parameters.scope = this.options.scope;
            }
        }

        if (parameters.grant_type === 'authorization_code') {
            if (!parameters.redirect_uri && this.options.redirectUri) {
                parameters.redirect_uri = this.options.redirectUri;
            }
        }

        extendClientAuthenticationParameters(parameters, this.options);

        return parameters;
    }

    // ------------------------------------------------------------------

    protected buildURLSearchParams(
        input: Record<string, any>,
    ) : URLSearchParams {
        return buildURLSearchParamsForTokenAPIRequest(input);
    }
}
