/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { ConfigInput as OAuth2ConfigInput } from '@hapic/oauth2';
import { OAuth2Client } from '@hapic/oauth2';
import { markInstanceof, matchesInstanceof, stripClientError } from 'hapic';
import { INSTAGRAM_AUTHORIZATION_ENDPOINT, INSTAGRAM_TOKEN_ENDPOINT } from '../constants';
import { InstagramTokenAPI } from './token';

export const INSTAGRAM_OAUTH2_CLIENT_INSTANCE = Symbol.for('@hapic/instagram/InstagramOAuth2Client');

/**
 * An OAuth2Client for Instagram Login: the Instagram endpoints by default,
 * no redirect followed, and a code exchange unwrapped from its `data` array.
 */
export class InstagramOAuth2Client extends OAuth2Client {
    declare public token: InstagramTokenAPI;

    constructor(input: OAuth2ConfigInput = {}) {
        const request = { ...input.request };

        // an explicit undefined keeps the default too
        request.redirect ??= 'manual';
        request.errorTransform ??= stripClientError;

        super({
            request,
            options: {
                authorizationEndpoint: INSTAGRAM_AUTHORIZATION_ENDPOINT,
                tokenEndpoint: INSTAGRAM_TOKEN_ENDPOINT,
                ...input.options,
            },
        });

        markInstanceof(this, INSTAGRAM_OAUTH2_CLIENT_INSTANCE);

        this.token = new InstagramTokenAPI({ client: this, options: this.options });
    }
}

export function isInstagramOAuth2Client(input: unknown): input is InstagramOAuth2Client {
    return matchesInstanceof(input, INSTAGRAM_OAUTH2_CLIENT_INSTANCE);
}
