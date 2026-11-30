/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

/**
 * A bearer token, or a function resolving one (called on every request,
 * e.g. to read a refreshed token). An empty token sends no header.
 */
export type BearerToken = string | (() => string | Promise<string>);

export type BearerTokenHookContext = {
    /**
     * The options holding the token. The object is held by reference and
     * read on every request, so a later change of `options.token` applies.
     * A per-request `bearerToken` takes precedence and leaves it unchanged.
     */
    options: { token?: BearerToken },
    /**
     * The URLs of the API (each reduced to its origin): the only origins
     * the token and the extra headers are sent to. Read on every request;
     * an undefined entry or a value that is no absolute URL is skipped.
     */
    origins: () => (string | undefined)[],
    /**
     * Further headers for the API origins (e.g. an API key), also set
     * when the request carries its own Authorization header. A header
     * the request sets itself is kept.
     */
    headers?: () => Record<string, string>,
};
