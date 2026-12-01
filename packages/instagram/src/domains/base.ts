/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { IClient, RequestBaseOptions } from 'hapic';
import { BaseAPI as SharedBaseAPI, createClient, isClient } from 'hapic';
import type { Options } from '../config';
import { INSTAGRAM_GRAPH_VERSION } from '../constants';
import { buildRequestOptions, registerTokenHook } from '../utils';
import type { RequestCallOptions } from './types';

export abstract class BaseAPI extends SharedBaseAPI<Options> {
    /**
     * Use the given client as it is, or build a dedicated one from request
     * options with the package's request defaults and its token hook, so a
     * standalone domain API sends `options.token` and a per-call token to the
     * API origin as the InstagramClient does.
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

    /**
     * Build a versioned path with encoded segments, e.g. v27.0/17841/media.
     *
     * @param segments
     */
    protected path(...segments: string[]): string {
        const version = this.options.version || INSTAGRAM_GRAPH_VERSION;

        return [version, ...segments.map((segment) => encodeURIComponent(segment))].join('/');
    }
}
