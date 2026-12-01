/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type {
    IClient,
    RequestBaseOptions,
    RequestOptions,
    Response,
    ResponseData,
    ResponseType,
} from 'hapic';
import {
    BaseAPI as SharedBaseAPI,
    createClient,
    isClient,
    isObject,
} from 'hapic';
import type { Options } from '../config';
import { buildRequestOptions, registerTokenHook } from '../utils';
import type { RequestCallOptions } from './types';

export abstract class BaseAPI extends SharedBaseAPI<Options> {
    /**
     * Use the given client as it is, or build a dedicated one from request
     * options with the package's request defaults and its token hook, so a
     * standalone domain API sends `options.token` and a per-call token to the
     * API origin as the TiktokClient does.
     *
     * @param input
     */
    override setClient(input?: IClient | RequestBaseOptions) {
        if (isClient(input)) {
            this.client = input;

            return;
        }

        const client = createClient(buildRequestOptions(input));

        registerTokenHook(client, () => this.options || {});

        this.client = client;
    }

    /**
     * Send a request through BaseAPI.call (any status outside 200 to 299
     * throws) and throw for a 2xx answer whose `error.code` is not 'ok'
     * (TikTok reports some refusals with HTTP 200).
     *
     * @param options
     */
    protected override async call<
        T = any,
        RT extends `${ResponseType}` = `${ResponseType.JSON}`,
    >(options: RequestOptions<RT>): Promise<Response<ResponseData<RT, T>>> {
        const response = await super.call<T, RT>(options);

        const data = response.data as unknown;

        if (
            isObject(data) &&
            isObject(data.error) &&
            data.error.code !== 'ok'
        ) {
            throw this.createError(options, response);
        }

        return response;
    }

    /**
     * Build the request options of a call: its `token` becomes the request's
     * `bearerToken`, which the client's token hook sends to the API origin only.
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
}
