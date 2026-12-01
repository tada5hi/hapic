/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { ClientError, RequestOptions } from 'hapic';
import { createClientError } from 'hapic';

function stripURL(input: string): string {
    try {
        const parsed = new URL(input);

        return parsed.origin + parsed.pathname;
    } catch {
        return '';
    }
}

/**
 * Rebuild an error with the request reduced to its method and its URL without
 * query and fragment, so neither the message nor the request carries a
 * credential of the URL or a header. The response keeps its status and its
 * decoded data; its URL loses the query and fragment too.
 */
export function redactClientError(error: ClientError): ClientError {
    const { response } = error;

    if (response && response.url) {
        try {
            Object.defineProperty(response, 'url', {
                value: stripURL(response.url),
                configurable: true,
                enumerable: true,
            });
        } catch {
            // a frozen response keeps its URL
        }
    }

    return createClientError({
        request: { method: error.request.method, url: stripURL(error.request.url) } as RequestOptions,
        response,
        code: error.code as any,
    });
}
