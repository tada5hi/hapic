/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { HeaderName } from '../header';
import type { HookReqFn } from '../hook';
import type { RequestOptions } from '../request';
import { BEARER_TOKEN_HEADERS } from './constants';
import type { BearerToken, BearerTokenHookContext } from './types';

function toOrigin(url: string | undefined) : string | undefined {
    if (!url) {
        return undefined;
    }

    try {
        const { origin } = new URL(url);

        return origin === 'null' ? undefined : origin;
    } catch {
        return undefined;
    }
}

async function resolveBearerToken(token?: BearerToken) : Promise<string | undefined> {
    const value = typeof token === 'function' ? await token() : token;

    return value || undefined;
}

/**
 * Create a request hook (HookName.REQUEST) that sends a bearer token only
 * to the API origins: `Authorization: Bearer <token>` with the request's
 * `bearerToken`, else `options.token`, unless the request carries an
 * Authorization header itself. An empty token (also an empty per-request
 * `bearerToken`) sends no header. The extra headers are added to every
 * request to an API origin. A request to any other origin (another host,
 * port or scheme) or to a relative URL is left unchanged.
 *
 * The headers the hook set are recorded on the request options: when an
 * error hook retries those options, the hook drops each one it set that
 * still holds its value and decides again, so the token is resolved again
 * (e.g. after a refresh) and a retry to another origin carries none of
 * them. A header the request or an error hook replaced is kept.
 *
 * Register it after any request hook that rewrites the URL, as it decides
 * by the URL it sees. A hook only sees the first request: set
 * `redirect: 'manual'` on the client (and call through BaseAPI.call), so
 * a redirect is never followed.
 *
 * @param context
 */
export function createBearerTokenHook(context: BearerTokenHookContext) : HookReqFn {
    return async (request) => {
        const options = request as RequestOptions & { [BEARER_TOKEN_HEADERS]?: Record<string, string> };
        const headers = options.headers as Headers;

        // the headers this hook set on an earlier pass of these options (a
        // retry) are not the request's own: drop each one still holding the
        // value set, so the retry is decided again by its URL.
        const previous = options[BEARER_TOKEN_HEADERS];

        if (typeof previous !== 'undefined') {
            const keys = Object.keys(previous);

            for (const key of keys) {
                if (headers.get(key) === previous[key]) {
                    headers.delete(key);
                }
            }

            delete options[BEARER_TOKEN_HEADERS];
        }

        const origin = toOrigin(options.url);

        if (!origin) {
            return options;
        }

        const origins = context.origins().map((url) => toOrigin(url));

        if (!origins.includes(origin)) {
            return options;
        }

        const set : Record<string, string> = {};

        if (!headers.has(HeaderName.AUTHORIZATION)) {
            const token = await resolveBearerToken(
                typeof options.bearerToken === 'undefined' ?
                    context.options.token :
                    options.bearerToken,
            );

            if (token) {
                headers.set(HeaderName.AUTHORIZATION, `Bearer ${token}`);
                set[HeaderName.AUTHORIZATION] = headers.get(HeaderName.AUTHORIZATION) as string;
            }
        }

        if (context.headers) {
            const extra = context.headers();
            const keys = Object.keys(extra);

            for (const key of keys) {
                if (!headers.has(key)) {
                    headers.set(key, extra[key]);
                    set[key] = headers.get(key) as string;
                }
            }
        }

        if (Object.keys(set).length > 0) {
            options[BEARER_TOKEN_HEADERS] = set;
        }

        return options;
    };
}
