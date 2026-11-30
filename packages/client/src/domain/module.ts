/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { withBase } from 'ufo';
import type { ResponseType } from '../constants';
import { createClientError, stripClientError } from '../error';
import { createClient, isClient } from '../instance';
import type { RequestBaseOptions, RequestOptions } from '../request';
import type { Response, ResponseData } from '../response';
import type { IClient } from '../types';
import type { BaseAPIContext } from './types';

/**
 * Shared base for the domain objects of a service client.
 *
 * It holds the client requests are issued through and an options object,
 * which is kept by reference so that all domain objects of one service
 * client can share it.
 */
export abstract class BaseAPI<
    OPTIONS extends Record<string, any> = Record<string, any>,
> {
    protected client!: IClient;

    protected options!: OPTIONS;

    // -----------------------------------------------------------------------------------

    constructor(context: BaseAPIContext<OPTIONS> = {}) {
        this.setClient(context.client);
        this.setOptions(context.options);
    }

    // -----------------------------------------------------------------------------------

    /**
     * Use the given client, or create a dedicated one from request options.
     *
     * @param input
     */
    setClient(input?: IClient | RequestBaseOptions) {
        this.client = isClient(input) ?
            input :
            createClient(input);
    }

    /**
     * Replace the options object (an empty object when omitted).
     *
     * @param options
     */
    setOptions(options?: OPTIONS) {
        this.options = options || ({} as OPTIONS);
    }

    /**
     * Set a single option on the (possibly shared) options object.
     *
     * @param key
     * @param value
     */
    setOption<K extends keyof OPTIONS>(key: K, value: OPTIONS[K]) {
        this.options[key] = value;
    }

    // -----------------------------------------------------------------------------------

    /**
     * Build the request options which override the client's base URL,
     * when a (non-empty) base URL is given.
     *
     * @param baseURL
     */
    protected withBaseURL(baseURL?: string) : Pick<RequestBaseOptions, 'baseURL'> {
        return baseURL ? { baseURL } : {};
    }

    // -----------------------------------------------------------------------------------

    /**
     * Send a request through the client and throw for any status outside
     * 200 to 299, a 3xx included (the client itself throws for 4xx and 5xx
     * only, and follows no redirect with `redirect: 'manual'`).
     * Such an error is thrown as it is: it does not pass the client's
     * responseError hooks, which run only for a 4xx or 5xx.
     *
     * @param options
     */
    protected async call<
        T = any,
        RT extends `${ResponseType}` = `${ResponseType.JSON}`,
    >(options: RequestOptions<RT>) : Promise<Response<ResponseData<RT, T>>> {
        const response = await this.client.request<T, RT>(options);

        if (response.status < 200 || response.status > 299) {
            throw this.createError(options, response);
        }

        return response;
    }

    /**
     * Build the HttpResponseError for a response the client does not throw
     * for itself (e.g. a 3xx, or a 2xx with an error body), with the
     * request's absolute URL (the response URL, else the request URL
     * resolved against the request's or client's base URL, without query),
     * and pass it through the request's errorTransform, else the client's,
     * else stripClientError. When the transform throws, the error is
     * returned stripped.
     *
     * @param options
     * @param response
     */
    protected createError(options: RequestOptions<any>, response: Response) : Error {
        const baseURL = options.baseURL || this.client.getBaseURL();
        const url = response.url ||
            (baseURL ? withBase(options.url, baseURL) : options.url);

        const error = createClientError({
            request: { ...options, url },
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
}
