/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { RequestOptions, Response } from 'hapic';
import { BaseAPI as SharedBaseAPI, createClientError, isObject } from 'hapic';
import type { Options } from '../config';

export abstract class BaseAPI extends SharedBaseAPI<Options> {
    /**
     * Send a request and throw an HttpResponseError for a status outside 200 to 299
     * and for a 2xx answer whose `error.code` is not 'ok' (TikTok reports some
     * refusals with HTTP 200).
     *
     * @param options
     */
    protected async call<T = any>(options: RequestOptions<'json'>): Promise<Response<T>> {
        const response = await this.client.request<T>(options);

        if (response.status < 200 || response.status > 299) {
            throw createClientError({ request: options, response });
        }

        const data = response.data as unknown;

        if (
            isObject(data) &&
            isObject(data.error) &&
            data.error.code !== 'ok'
        ) {
            throw createClientError({ request: options, response });
        }

        return response;
    }
}
