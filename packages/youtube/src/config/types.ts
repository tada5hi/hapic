/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { OAuth2Client, Options as OAuth2Options } from '@hapic/oauth2';
import type { BearerToken, ClientOptionsInput } from 'hapic';

export type Options = {
    /**
     * The user's access token (or a function called per request),
     * sent as bearer token to the API origins only.
     */
    token?: BearerToken,

    /**
     * The options of the inner OAuth2 client (completed with Google's
     * endpoints), or a ready OAuth2 client used as it is.
     */
    oauth2?: OAuth2Options | OAuth2Client,

    /**
     * API key, sent as x-goog-api-key to the API origins.
     */
    apiKey?: string,

    /**
     * Base URL of the upload API.
     */
    uploadURL?: string,
};

export type Config = {
    request: ClientOptionsInput,
    options?: Options,
};

export type ConfigInput = Partial<Config>;
