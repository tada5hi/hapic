/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { RequestOptions, Response } from 'hapic';
import { BaseAPI as SharedBaseAPI, createClientError } from 'hapic';
import type { Options } from '../config';

export abstract class BaseAPI extends SharedBaseAPI<Options> {
    /**
     * Send a request and throw an HttpResponseError for a status outside 200 to 299,
     * as the client does not follow redirects and throws for 4xx and 5xx only.
     *
     * @param options
     */
    protected async call<T = any>(options: RequestOptions<'json'>): Promise<Response<T>> {
        const response = await this.client.request<T>(options);

        if (response.status < 200 || response.status > 299) {
            throw createClientError({ request: options, response });
        }

        return response;
    }

    /**
     * Join the array values of a query with commas.
     *
     * @param query
     */
    protected joinQuery(query: Record<string, any>): Record<string, any> {
        const output: Record<string, any> = {};

        const keys = Object.keys(query);

        for (const key of keys) {
            const value = query[key];

            if (typeof value === 'undefined') {
                continue;
            }

            output[key] = Array.isArray(value) ? value.join(',') : value;
        }

        return output;
    }
}
