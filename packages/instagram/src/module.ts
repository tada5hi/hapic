/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { OAuth2Client } from '@hapic/oauth2';
import type { ClientOptionsInput } from 'hapic';
import {
    Client,
    HookName,
    markInstanceof,
    stripClientError,
} from 'hapic';
import type { ConfigInput, Options } from './config';
import {
    INSTAGRAM_AUTHORIZATION_ENDPOINT,
    INSTAGRAM_GRAPH_URL,
    INSTAGRAM_TOKEN_ENDPOINT,
} from './constants';
import {
    ContainerAPI, 
    LongLivedTokenAPI, 
    MediaAPI, 
    UserAPI,
} from './domains';
import { createTokenHook, unwrapTokenAnswer } from './utils';

export const INSTAGRAM_CLIENT_INSTANCE = Symbol.for('@hapic/instagram/InstagramClient');

export class InstagramClient extends Client {
    public readonly options: Options;

    public readonly oauth2: OAuth2Client;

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

        this.on(HookName.REQUEST, createTokenHook({
            options,
            origins: () => [this.getBaseURL() as string],
        }));

        // The inner client keeps the base URL (the long-lived token calls are
        // relative to it) but not the default headers of the API client.
        const { headers, ...oauth2Request } = request;

        this.oauth2 = new OAuth2Client({
            request: {
                responseTransform: unwrapTokenAnswer,
                ...oauth2Request,
            },
            options: {
                authorizationEndpoint: INSTAGRAM_AUTHORIZATION_ENDPOINT,
                tokenEndpoint: INSTAGRAM_TOKEN_ENDPOINT,
                ...input.oauth2,
            },
        });

        this.container = new ContainerAPI({ client: this, options });
        this.longLivedToken = new LongLivedTokenAPI({ client: this.oauth2 });
        this.media = new MediaAPI({ client: this, options });
        this.user = new UserAPI({ client: this, options });
    }
}
