/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { ClientOptionsInput } from 'hapic';

export type TokenProvider = () => string | Promise<string>;

export type Options = {
    /**
     * Bearer token (or a provider called per request),
     * sent to the API origin only.
     */
    token?: string | TokenProvider,
};

export type OAuthOptions = {
    /**
     * The client key of the TikTok app (sent as client_key).
     */
    clientKey?: string,

    clientSecret?: string,

    redirectUri?: string,

    /**
     * Default scopes of the consent URL.
     */
    scope?: string | string[],

    authorizationEndpoint?: string,

    tokenEndpoint?: string,

    revocationEndpoint?: string,
};

export type Config = {
    request: ClientOptionsInput,
    options?: Options,
    oauth?: OAuthOptions,
};

export type ConfigInput = Partial<Config>;
