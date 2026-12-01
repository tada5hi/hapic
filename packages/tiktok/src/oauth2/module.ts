/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { ConfigInput as OAuth2ConfigInput } from '@hapic/oauth2';
import { OAuth2Client } from '@hapic/oauth2';
import { markInstanceof, matchesInstanceof, stripClientError } from 'hapic';
import {
    TIKTOK_AUTHORIZATION_ENDPOINT,
    TIKTOK_REVOCATION_ENDPOINT,
    TIKTOK_TOKEN_ENDPOINT,
} from '../constants';
import { TiktokAuthorizeAPI } from './authorize';
import { TiktokTokenAPI } from './token';

export const TIKTOK_OAUTH2_CLIENT_INSTANCE = Symbol.for('@hapic/tiktok/TiktokOAuth2Client');

/**
 * An OAuth2Client for TikTok's OAuth v2: the TikTok endpoints by default,
 * no redirect followed, the client id sent as `client_key`, comma-joined
 * scopes, no scope on a refresh, and a 2xx answer with an error thrown.
 */
export class TiktokOAuth2Client extends OAuth2Client {
    declare public authorize: TiktokAuthorizeAPI;

    declare public token: TiktokTokenAPI;

    constructor(input: OAuth2ConfigInput = {}) {
        const request = { ...input.request };

        // an explicit undefined keeps the default too
        request.redirect ??= 'manual';
        request.errorTransform ??= stripClientError;

        super({
            request,
            options: {
                authorizationEndpoint: TIKTOK_AUTHORIZATION_ENDPOINT,
                tokenEndpoint: TIKTOK_TOKEN_ENDPOINT,
                revocationEndpoint: TIKTOK_REVOCATION_ENDPOINT,
                ...input.options,
            },
        });

        markInstanceof(this, TIKTOK_OAUTH2_CLIENT_INSTANCE);

        this.authorize = new TiktokAuthorizeAPI({ client: this, options: this.options });
        this.token = new TiktokTokenAPI({ client: this, options: this.options });
    }
}

export function isTiktokOAuth2Client(input: unknown): input is TiktokOAuth2Client {
    return matchesInstanceof(input, TIKTOK_OAUTH2_CLIENT_INSTANCE);
}
