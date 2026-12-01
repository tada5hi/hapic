/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { ClientError, RequestOptions } from 'hapic';
import { createClientError } from 'hapic';

/**
 * Rebuild an error with the request reduced to its method and its URL without
 * query and fragment, so neither the message nor the request carries a
 * credential of the URL or a header. The response is kept.
 */
export function redactClientError(error: ClientError): ClientError {
    let url: string;

    try {
        const parsed = new URL(error.request.url);

        url = parsed.origin + parsed.pathname;
    } catch {
        url = '';
    }

    return createClientError({
        request: { method: error.request.method, url } as RequestOptions,
        response: error.response,
        code: error.code as any,
    });
}
