/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { ClientOptionsInput } from 'hapic';
import {
    Client,
    HookName,
    markInstanceof,
    stripClientError,
} from 'hapic';
import type { ConfigInput, Options } from './config';
import { TIKTOK_API_URL } from './constants';
import {
    CreatorAPI,
    OAuthAPI,
    PublishAPI,
    UploadAPI,
} from './domains';
import { createTokenHook } from './utils';

export const TIKTOK_CLIENT_INSTANCE = Symbol.for('@hapic/tiktok/TiktokClient');

export class TiktokClient extends Client {
    public readonly options: Options;

    public readonly oauth: OAuthAPI;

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

        this.on(HookName.REQUEST, createTokenHook({
            options,
            origins: () => [this.getBaseURL() as string],
        }));

        const {
            baseURL,
            headers,
            ...oauthRequest
        } = request;

        this.oauth = new OAuthAPI({
            client: this,
            options,
            request: oauthRequest,
            oauth: input.oauth,
        });

        this.creator = new CreatorAPI({ client: this, options });
        this.publish = new PublishAPI({ client: this, options });
        this.upload = new UploadAPI({ client: this, options });
    }
}
