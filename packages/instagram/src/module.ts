/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { isClient as isOAuth2Client } from '@hapic/oauth2';
import type { BearerToken, ClientOptionsInput } from 'hapic';
import {
    Client,
    HookName,
    createBearerTokenHook,
    markInstanceof,
    stripClientError,
} from 'hapic';
import type { ConfigInput, Options } from './config';
import { InstagramError, InstagramErrorCode } from './error';
import { INSTAGRAM_GRAPH_URL } from './constants';
import {
    ContainerAPI,
    LongLivedTokenAPI,
    MediaAPI,
    UserAPI,
} from './domains';
import { InstagramOAuth2Client, isInstagramOAuth2Client } from './oauth2';

export const INSTAGRAM_CLIENT_INSTANCE = Symbol.for('@hapic/instagram/InstagramClient');

export class InstagramClient extends Client {
    public readonly options: Options;

    public readonly oauth2: InstagramOAuth2Client;

    public readonly container: ContainerAPI;

    public readonly longLivedToken: LongLivedTokenAPI;

    public readonly media: MediaAPI;

    public readonly user: UserAPI;

    // -----------------------------------------------------------------------------------

    constructor(input: ConfigInput = {}) {
        const request: ClientOptionsInput = {
            redirect: 'manual',
            errorTransform: stripClientError,
            ...input.request,
        };

        request.baseURL ||= INSTAGRAM_GRAPH_URL;

        super(request);

        markInstanceof(this, INSTAGRAM_CLIENT_INSTANCE);

        // one options object, shared by all domain objects
        const options = input.options || {};

        this.options = options;

        this.on(HookName.REQUEST, createBearerTokenHook({
            options,
            origins: () => [this.getBaseURL()],
        }));

        // The inner clients keep the request defaults (redirect: 'manual',
        // errorTransform, transport, ...) but not the default headers.
        const { headers, ...innerRequest } = request;

        this.oauth2 = this.createOAuth2Client(innerRequest);

        this.container = new ContainerAPI({ client: this, options });
        // The long-lived token calls carry the token in the query: a client of
        // their own on the Graph API, without the token hook.
        this.longLivedToken = new LongLivedTokenAPI({ client: innerRequest, options });
        this.media = new MediaAPI({ client: this, options });
        this.user = new UserAPI({ client: this, options });
    }

    // -----------------------------------------------------------------------------------

    /**
     * Set the user's access token (or a function called per request).
     *
     * @param token
     */
    setToken(token: BearerToken): void {
        this.options.token = token;
    }

    unsetToken(): void {
        delete this.options.token;
    }

    // -----------------------------------------------------------------------------------

    /**
     * The inner client keeps the request defaults but not the base URL; a
     * passed InstagramOAuth2Client is used as it is, any other OAuth2Client
     * is refused.
     *
     * @throws InstagramError
     * @param request
     */
    protected createOAuth2Client(request: ClientOptionsInput): InstagramOAuth2Client {
        const { oauth2 } = this.options;

        if (isInstagramOAuth2Client(oauth2)) {
            return oauth2;
        }

        // any other OAuth2Client would skip the provider's rules
        if (isOAuth2Client(oauth2)) {
            throw new InstagramError({
                code: InstagramErrorCode.OAUTH2_CLIENT_INVALID,
                message: 'The oauth2 option must be OAuth2 options or a InstagramOAuth2Client.',
            });
        }

        const { baseURL, ...oauth2Request } = request;

        return new InstagramOAuth2Client({
            request: oauth2Request,
            options: oauth2,
        });
    }
}
