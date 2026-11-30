/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { OAuth2Client } from '@hapic/oauth2';
import type { TokenBaseOptions } from '@hapic/oauth2';
import type { ClientOptionsInput, RequestOptions, Response } from 'hapic';
import {
    HookName,
    createClientError,
    isObject,
    stripClientError,
} from 'hapic';
import type { OAuthOptions } from '../../config';
import {
    TIKTOK_AUTHORIZATION_ENDPOINT,
    TIKTOK_REVOCATION_ENDPOINT,
    TIKTOK_TOKEN_ENDPOINT,
} from '../../constants';
import { TiktokError, TiktokErrorCode } from '../../error';
import { BaseAPI } from '../base';
import type { RequestCallOptions } from '../types';
import type {
    AuthorizationCodeParameters,
    AuthorizeURLParameters,
    OAuthAPIContext,
    TiktokToken,
    TiktokTokenAnswer,
} from './types';

export class OAuthAPI extends BaseAPI {
    protected oauth: OAuthOptions;

    protected grantClient: OAuth2Client;

    protected revokeClient: OAuth2Client;

    constructor(context: OAuthAPIContext = {}) {
        super(context);

        this.oauth = context.oauth || {};

        this.grantClient = this.createOAuth2Client(context.request, true);
        this.revokeClient = this.createOAuth2Client(context.request, false);
    }

    // -----------------------------------------------------------------------------------

    buildAuthorizeURL(parameters: AuthorizeURLParameters = {}): string {
        const clientKey = this.requireClientKey();

        const url = new URL(this.oauth.authorizationEndpoint || TIKTOK_AUTHORIZATION_ENDPOINT);

        url.searchParams.set('client_key', clientKey);
        url.searchParams.set('response_type', 'code');

        const scope = parameters.scope || this.oauth.scope;

        if (scope && scope.length > 0) {
            url.searchParams.set('scope', Array.isArray(scope) ? scope.join(',') : scope);
        }

        const redirectUri = parameters.redirect_uri || this.oauth.redirectUri;

        if (redirectUri) {
            url.searchParams.set('redirect_uri', redirectUri);
        }

        if (parameters.state) {
            url.searchParams.set('state', parameters.state);
        }

        if (typeof parameters.disable_auto_auth !== 'undefined') {
            url.searchParams.set('disable_auto_auth', `${parameters.disable_auto_auth}`);
        }

        if (parameters.code_challenge) {
            url.searchParams.set('code_challenge', parameters.code_challenge);
            url.searchParams.set('code_challenge_method', parameters.code_challenge_method || 'S256');
        }

        return url.href;
    }

    async createWithAuthorizationCode(
        parameters: AuthorizationCodeParameters,
        options: RequestCallOptions = {},
    ): Promise<TiktokToken> {
        const clientKey = this.requireClientKey();

        const token = await this.grantClient.token.createWithAuthorizationCode<
            { client_key: string },
            TiktokTokenAnswer
        >(
            { ...parameters, client_key: clientKey },
            this.buildTokenOptions(options),
        );

        return token as TiktokToken;
    }

    async createWithRefreshToken(
        refreshToken: string,
        options: RequestCallOptions = {},
    ): Promise<TiktokToken> {
        const clientKey = this.requireClientKey();

        const token = await this.grantClient.token.createWithRefreshToken<
            { client_key: string },
            TiktokTokenAnswer
        >(
            { refresh_token: refreshToken, client_key: clientKey },
            this.buildTokenOptions(options),
        );

        return token as TiktokToken;
    }

    async revoke(token: string, options: RequestCallOptions = {}): Promise<void> {
        const clientKey = this.requireClientKey();

        // revoke does not fill the client secret from the options
        await this.revokeClient.token.revoke(
            {
                token,
                client_key: clientKey,
                ...(this.oauth.clientSecret ? { client_secret: this.oauth.clientSecret } : {}),
            },
            this.buildTokenOptions(options),
        );
    }

    // -----------------------------------------------------------------------------------

    protected requireClientKey(): string {
        if (!this.oauth.clientKey) {
            throw new TiktokError({
                code: TiktokErrorCode.CLIENT_KEY_MISSING,
                message: 'The oauth option clientKey is required.',
            });
        }

        return this.oauth.clientKey;
    }

    protected buildTokenOptions(options: RequestCallOptions): TokenBaseOptions {
        const output: TokenBaseOptions = {};

        if (options.signal) {
            output.signal = options.signal;
        }

        if (typeof options.timeout !== 'undefined') {
            output.timeout = options.timeout;
        }

        return output;
    }

    /**
     * The token API returns the parsed token only, so the OAuth2Client's hook
     * rejects a 2xx answer that is an OAuth error (or, for a grant, has no access token).
     *
     * @param request
     * @param requireToken
     */
    protected createOAuth2Client(request: ClientOptionsInput | undefined, requireToken: boolean): OAuth2Client {
        // no clientId (TikTok names it client_key) and no scope (it would be added to refresh requests)
        const endpoint = requireToken ?
            this.oauth.tokenEndpoint || TIKTOK_TOKEN_ENDPOINT :
            this.oauth.revocationEndpoint || TIKTOK_REVOCATION_ENDPOINT;

        const client = new OAuth2Client({
            request: {
                errorTransform: stripClientError,
                ...request,
            },
            options: {
                clientSecret: this.oauth.clientSecret,
                redirectUri: this.oauth.redirectUri,
                authorizationEndpoint: this.oauth.authorizationEndpoint || TIKTOK_AUTHORIZATION_ENDPOINT,
                tokenEndpoint: this.oauth.tokenEndpoint || TIKTOK_TOKEN_ENDPOINT,
                revocationEndpoint: this.oauth.revocationEndpoint || TIKTOK_REVOCATION_ENDPOINT,
            },
        });

        client.on(HookName.RESPONSE, (response: Response) => {
            const failed = response.status < 200 ||
                response.status > 299 ||
                (isObject(response.data) && typeof response.data.error === 'string') ||
                (requireToken && (!isObject(response.data) || typeof response.data.access_token !== 'string'));

            if (failed) {
                // hapic's Response carries no request
                throw createClientError({
                    request: { method: 'POST', url: response.url || endpoint } as RequestOptions,
                    response,
                });
            }

            return response;
        });

        return client;
    }
}
