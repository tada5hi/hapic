/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { HookReqFn } from 'hapic';
import { HeaderName } from 'hapic';

function originOf(url: string): string | undefined {
    try {
        return new URL(url).origin;
    } catch {
        return undefined;
    }
}

/**
 * Create a request hook which sets the extra headers on requests to an API origin,
 * and `Authorization: Bearer <token>` on those which carry no Authorization header themselves.
 */
export function createTokenHook(context: {
    options: { token?: string | (() => string | Promise<string>) },
    /**
     * The API origins (or URLs, reduced to their origin) the token may be sent to.
     */
    origins: () => string[],
    /**
     * Further headers for the API origins, e.g. an API key.
     */
    headers?: () => Record<string, string>,
}): HookReqFn {
    return async (request) => {
        const origin = originOf(request.url);

        if (!origin) {
            return request;
        }

        const origins = context.origins()
            .map((url) => originOf(url))
            .filter(Boolean);

        if (!origins.includes(origin)) {
            return request;
        }

        const headers = request.headers as Headers;

        if (!headers.has(HeaderName.AUTHORIZATION)) {
            const { token } = context.options;
            const value = typeof token === 'function' ? await token() : token;

            if (value) {
                headers.set(HeaderName.AUTHORIZATION, `Bearer ${value}`);
            }
        }

        const extra = context.headers ? context.headers() : {};
        const keys = Object.keys(extra);

        for (const key of keys) {
            headers.set(key, extra[key]);
        }

        return request;
    };
}
