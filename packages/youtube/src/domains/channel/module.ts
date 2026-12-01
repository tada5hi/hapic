/*
 * Copyright (c) 2026.
 * Author Peter Placzek (tada5hi)
 * For the full copyright and license information,
 * view the LICENSE file that was distributed with this source code.
 */

import { MethodName } from 'hapic';
import { BaseAPI } from '../base';
import type { ListResponse, RequestCallOptions } from '../types';
import type { Channel, ChannelListQuery } from './types';

export class ChannelAPI extends BaseAPI {
    /**
     * List channels (GET channels).
     *
     * @throws Error
     * @param query
     * @param options
     */
    async getMany(
        query: ChannelListQuery,
        options: RequestCallOptions = {},
    ): Promise<ListResponse<Channel>> {
        const response = await this.call<ListResponse<Channel>>({
            ...this.withCallOptions(options),
            method: MethodName.GET,
            url: 'channels',
            params: this.joinQuery(query),
        });

        return response.data as ListResponse<Channel>;
    }
}
