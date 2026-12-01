/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { OAuth2Client, isClient as isOAuth2Client } from '@hapic/oauth2';
import type { BearerToken, ClientOptionsInput } from 'hapic';
import {
    Client,
    HookName,
    createBearerTokenHook,
    markInstanceof,
    stripClientError,
} from 'hapic';
import type { ConfigInput, Options } from './config';
import {
    GOOGLE_AUTHORIZATION_ENDPOINT,
    GOOGLE_REVOCATION_ENDPOINT,
    GOOGLE_TOKEN_ENDPOINT,
    YOUTUBE_API_URL,
    YOUTUBE_UPLOAD_URL,
    YoutubeHeaderName,
} from './constants';
import {
    ChannelAPI,
    PlaylistItemAPI,
    UploadAPI,
    VideoAPI,
} from './domains';

export const YOUTUBE_CLIENT_INSTANCE = Symbol.for('@hapic/youtube/YoutubeClient');

export class YoutubeClient extends Client {
    public readonly options: Options;

    public readonly oauth2: OAuth2Client;

    public readonly channel: ChannelAPI;

    public readonly playlistItem: PlaylistItemAPI;

    public readonly upload: UploadAPI;

    public readonly video: VideoAPI;

    // -----------------------------------------------------------------------------------

    constructor(input: ConfigInput = {}) {
        const request: ClientOptionsInput = {
            redirect: 'manual',
            errorTransform: stripClientError,
            ...input.request,
        };

        request.baseURL ||= YOUTUBE_API_URL;

        super(request);

        markInstanceof(this, YOUTUBE_CLIENT_INSTANCE);

        // one options object, shared by all domain objects
        const options = input.options || {};

        this.options = options;

        this.on(HookName.REQUEST, createBearerTokenHook({
            options,
            origins: () => [
                this.getBaseURL(),
                options.uploadURL || YOUTUBE_UPLOAD_URL,
            ],
            headers: (): Record<string, string> => {
                const { apiKey } = options;

                return apiKey ? { [YoutubeHeaderName.API_KEY]: apiKey } : {};
            },
        }));

        this.oauth2 = this.createOAuth2Client(request);

        this.channel = new ChannelAPI({ client: this, options });
        this.playlistItem = new PlaylistItemAPI({ client: this, options });
        this.upload = new UploadAPI({ client: this, options });
        this.video = new VideoAPI({ client: this, options });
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
     * default headers of the API client; a ready OAuth2 client is used as it is.
     *
     * @param request
     */
    protected createOAuth2Client(request: ClientOptionsInput): OAuth2Client {
        const { oauth2 } = this.options;

        if (isOAuth2Client(oauth2)) {
            return oauth2;
        }

        const {
            baseURL,
            headers,
            ...oauth2Request
        } = request;

        return new OAuth2Client({
            request: oauth2Request,
            options: {
                authorizationEndpoint: GOOGLE_AUTHORIZATION_ENDPOINT,
                tokenEndpoint: GOOGLE_TOKEN_ENDPOINT,
                revocationEndpoint: GOOGLE_REVOCATION_ENDPOINT,
                ...oauth2,
            },
        });
    }
}
