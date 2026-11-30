/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { Options as OAuth2Options } from '@hapic/oauth2';
import type { ClientOptionsInput } from 'hapic';

export type TokenProvider = () => string | Promise<string>;

export type Options = {
    /**
     * Bearer token (or a provider called per request),
     * sent to the API origin only.
     */
    token?: string | TokenProvider,

    /**
     * Graph API version, e.g. v27.0.
     */
    version?: string,
};

export type Config = {
    request: ClientOptionsInput,
    options?: Options,
    oauth2?: OAuth2Options,
};

export type ConfigInput = Partial<Config>;
