/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { RequestOptions } from '../../request';
import type { ClientError } from '../module';
import { createClientError } from './create';

function stripURL(input: string): string {
    try {
        const parsed = new URL(input);

        return parsed.origin + parsed.pathname;
    } catch {
        return '';
    }
}

/**
 * The response with its URL reduced to origin and path: the response itself
 * when its URL can be replaced, else (e.g. a response an error hook froze) a
 * plain copy of its status, headers and decoded data, never the original URL.
 */
function redactResponse(response: ClientError['response']): ClientError['response'] {
    if (!response || !response.url) {
        return response;
    }

    const url = stripURL(response.url);

    try {
        Object.defineProperty(response, 'url', {
            value: url,
            configurable: true,
            enumerable: true,
        });
    } catch {
        // replaced by the copy below
    }

    if (response.url === url) {
        return response;
    }

    return {
        ok: response.ok,
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
        data: response.data,
        url,
    } as unknown as ClientError['response'];
}

/**
 * Rebuild an error with the request reduced to its method and its URL without
 * query and fragment, so neither the message nor the request carries a
 * credential of the URL or a header. The response keeps its status, headers
 * and decoded data; its URL loses the query and fragment too.
 */
export function redactClientError(error: ClientError): ClientError {
    return createClientError({
        request: { method: error.request.method, url: stripURL(error.request.url) } as RequestOptions,
        response: redactResponse(error.response),
        code: error.code as any,
    });
}
