/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { Options as OAuth2Options } from '@hapic/oauth2';
import type { BearerToken, ClientOptionsInput } from 'hapic';
import type { InstagramOAuth2Client } from '../oauth2';

export type Options = {
    /**
     * The user's access token (or a function called per request),
     * sent as bearer token to the API origin only.
     */
    token?: BearerToken,

    /**
     * The options of the inner OAuth2 client (completed with the Instagram
     * endpoints), or a ready InstagramOAuth2Client used as it is.
     */
    oauth2?: OAuth2Options | InstagramOAuth2Client,

    /**
     * Graph API version, e.g. v27.0.
     */
    version?: string,
};

export type Config = {
    request: ClientOptionsInput,
    options?: Options,
};

export type ConfigInput = Partial<Config>;
