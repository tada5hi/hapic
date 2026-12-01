/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import type { RequestBaseOptions } from 'hapic';
import { BaseAPI as SharedBaseAPI } from 'hapic';
import type { Options } from '../config';
import { INSTAGRAM_GRAPH_VERSION } from '../constants';
import type { RequestCallOptions } from './types';

export abstract class BaseAPI extends SharedBaseAPI<Options> {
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
