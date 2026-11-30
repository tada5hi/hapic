/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { HeaderName } from '../header';
import type { HookReqFn } from '../hook';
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
 * `token`, else `options.token`, unless the request carries an
 * Authorization header itself. The extra headers are added to every
 * request to an API origin. A request to any other origin (another host,
 * port or scheme) or to a relative URL is left unchanged.
 *
 * A hook only sees the first request: set `redirect: 'manual'` on the
 * client (and call through BaseAPI.call), so a redirect is never followed.
 *
 * @param context
 */
export function createBearerTokenHook(context: BearerTokenHookContext) : HookReqFn {
    return async (request) => {
        const origin = toOrigin(request.url);

        if (!origin) {
            return request;
        }

        const origins = context.origins().map((url) => toOrigin(url));

        if (!origins.includes(origin)) {
            return request;
        }

        const headers = request.headers as Headers;

        if (!headers.has(HeaderName.AUTHORIZATION)) {
            const token = await resolveBearerToken(
                typeof request.token === 'undefined' ?
                    context.options.token :
                    request.token,
            );

            if (token) {
                headers.set(HeaderName.AUTHORIZATION, `Bearer ${token}`);
            }
        }

        if (context.headers) {
            const extra = context.headers();
            const keys = Object.keys(extra);

            for (const key of keys) {
                if (!headers.has(key)) {
                    headers.set(key, extra[key]);
                }
            }
        }

        return request;
    };
}
