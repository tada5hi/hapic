/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { RequestOptions, Response } from 'hapic';
import { BaseAPI as SharedBaseAPI, createClientError, stripClientError } from 'hapic';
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
            throw this.createError(options, response);
        }

        return response;
    }

    /**
     * Build the HttpResponseError for an answer the client does not throw for itself,
     * with the request's absolute URL, and pass it through the request's errorTransform,
     * else the client's, else stripClientError, as the client does for 4xx and 5xx
     * (a transform that throws leaves the error stripped).
     *
     * @param options
     * @param response
     */
    protected createError(options: RequestOptions<'json'>, response: Response): unknown {
        const error = createClientError({
            request: { ...options, url: response.url || this.resolveURL(options) },
            response,
        });

        const transform = options.errorTransform ??
            this.client.defaults.errorTransform ??
            stripClientError;

        try {
            return transform(error);
        } catch {
            return stripClientError(error);
        }
    }

    /**
     * Resolve the URL of a request against its base URL, else the client's, without query.
     *
     * @param options
     */
    protected resolveURL(options: RequestOptions<'json'>): string {
        const url = options.url || '';

        if (/^[a-z][a-z\d+\-.]*:\/\//i.test(url)) {
            return url;
        }

        const baseURL = options.baseURL || this.client.getBaseURL();

        if (!baseURL) {
            return url;
        }

        return `${baseURL.replace(/\/+$/, '')}/${url.replace(/^\/+/, '')}`;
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
