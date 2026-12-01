/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { RequestBaseOptions } from 'hapic';
import { BaseAPI as SharedBaseAPI } from 'hapic';
import type { Options } from '../config';
import type { RequestCallOptions } from './types';

export abstract class BaseAPI extends SharedBaseAPI<Options> {
    /**
     * Build the request options of a call: its `token` becomes the request's
     * `bearerToken`, which the client's token hook sends to the API origins only.
     *
     * @param options
     */
    protected withCallOptions<T extends RequestCallOptions>(
        options: T,
    ): Omit<T, 'token'> & Pick<RequestBaseOptions, 'bearerToken'> {
        const { token, ...output } = options;

        return typeof token === 'undefined' ?
            output :
            { ...output, bearerToken: token };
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
