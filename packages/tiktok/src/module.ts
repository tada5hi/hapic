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
import { TiktokError, TiktokErrorCode } from './error';
import { TIKTOK_API_URL } from './constants';
import {
    CreatorAPI,
    PublishAPI,
    UploadAPI,
} from './domains';
import { TiktokOAuth2Client, isTiktokOAuth2Client } from './oauth2';

export const TIKTOK_CLIENT_INSTANCE = Symbol.for('@hapic/tiktok/TiktokClient');

export class TiktokClient extends Client {
    public readonly options: Options;

    public readonly oauth2: TiktokOAuth2Client;

    public readonly creator: CreatorAPI;

    public readonly publish: PublishAPI;

    public readonly upload: UploadAPI;

    // -----------------------------------------------------------------------------------

    constructor(input: ConfigInput = {}) {
        const request: ClientOptionsInput = {
            redirect: 'manual',
            errorTransform: stripClientError,
            ...input.request,
        };

        request.baseURL ||= TIKTOK_API_URL;

        super(request);

        markInstanceof(this, TIKTOK_CLIENT_INSTANCE);

        // one options object, shared by all domain objects
        const options = input.options || {};

        this.options = options;

        // never the upload host of an upload_url: the token stays on the API origin
        this.on(HookName.REQUEST, createBearerTokenHook({
            options,
            origins: () => [this.getBaseURL()],
        }));

        this.oauth2 = this.createOAuth2Client(request);

        this.creator = new CreatorAPI({ client: this, options });
        this.publish = new PublishAPI({ client: this, options });
        this.upload = new UploadAPI({ client: this, options });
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
     * The inner client keeps the request defaults (redirect: 'manual',
     * errorTransform, transport, ...) but neither the base URL nor the
     * default headers of the API client; a passed TiktokOAuth2Client is used
     * as it is, any other OAuth2Client is refused.
     *
     * @throws TiktokError
     * @param request
     */
    protected createOAuth2Client(request: ClientOptionsInput): TiktokOAuth2Client {
        const { oauth2 } = this.options;

        if (isTiktokOAuth2Client(oauth2)) {
            return oauth2;
        }

        // any other OAuth2Client would skip the provider's rules
        if (isOAuth2Client(oauth2)) {
            throw new TiktokError({
                code: TiktokErrorCode.OAUTH2_CLIENT_INVALID,
                message: 'The oauth2 option must be OAuth2 options or a TiktokOAuth2Client.',
            });
        }

        const {
            baseURL,
            headers,
            ...oauth2Request
        } = request;

        return new TiktokOAuth2Client({
            request: oauth2Request,
            options: oauth2,
        });
    }
}
